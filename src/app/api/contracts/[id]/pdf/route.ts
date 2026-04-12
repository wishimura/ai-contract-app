import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';
import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';

export const maxDuration = 60;
export const runtime = 'nodejs';

async function getBrowser() {
  const executablePath =
    process.env.PUPPETEER_EXECUTABLE_PATH || (await chromium.executablePath());

  return puppeteer.launch({
    args: [...chromium.args, '--no-sandbox', '--disable-setuid-sandbox'],
    executablePath,
    headless: true,
  });
}

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let browser;
  try {
    const result = await sql`
      SELECT c.*, cu.name as customer_name
      FROM contracts c
      LEFT JOIN customers cu ON c.customer_id = cu.id
      WHERE c.id = ${id}
    `;

    if (result.length === 0) {
      return NextResponse.json({ error: '契約が見つかりません' }, { status: 404 });
    }

    const contract = result[0];

    if (!contract.generated_html) {
      return NextResponse.json({ error: '先に契約書を生成してください' }, { status: 400 });
    }

    // Load Japanese font from Google Fonts (serverless chromium has no Japanese fonts)
    const fullHtml = `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="utf-8">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;700&display=swap" rel="stylesheet">
  <style>
    * { font-family: 'Noto Sans JP', sans-serif; }
    body { margin: 0; padding: 0; }
  </style>
</head>
<body>${contract.generated_html}</body>
</html>`;

    browser = await getBrowser();
    const page = await browser.newPage();

    // Load with networkidle0 so Google Fonts CSS finishes downloading
    await page.setContent(fullHtml, {
      waitUntil: 'networkidle0',
      timeout: 45000,
    });

    // Explicitly wait for all web fonts to be loaded
    await page.evaluate(async () => {
      await document.fonts.ready;
    });

    const pdfBuffer = await page.pdf({
      format: 'A4',
      margin: { top: '20mm', right: '15mm', bottom: '20mm', left: '15mm' },
      printBackground: true,
    });
    await browser.close();
    browser = undefined;

    await sql`
      INSERT INTO contract_history (contract_id, action, details)
      VALUES (${id}, 'pdf_download', 'PDFをダウンロードしました')
    `;

    const now = new Date();
    const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
    const fileName = `契約書_${contract.customer_name || 'unknown'}_${dateStr}.pdf`;

    return new NextResponse(Buffer.from(pdfBuffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`,
      },
    });
  } catch (error) {
    console.error('Error generating PDF:', error);
    if (browser) {
      try { await browser.close(); } catch {}
    }
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { error: `PDF生成に失敗しました: ${message}` },
      { status: 500 }
    );
  }
}
