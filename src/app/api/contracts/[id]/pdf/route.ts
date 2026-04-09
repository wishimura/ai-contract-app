import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';
import puppeteer from 'puppeteer';

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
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

    const fullHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;700&display=swap');
          body { font-family: 'Noto Sans JP', sans-serif; margin: 0; padding: 0; }
        </style>
      </head>
      <body>${contract.generated_html}</body>
      </html>
    `;

    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });
    const page = await browser.newPage();
    await page.setContent(fullHtml, { waitUntil: 'networkidle0' });
    const pdfBuffer = await page.pdf({
      format: 'A4',
      margin: { top: '20mm', right: '15mm', bottom: '20mm', left: '15mm' },
      printBackground: true,
    });
    await browser.close();

    // Record download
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
    return NextResponse.json({ error: 'PDF生成に失敗しました' }, { status: 500 });
  }
}
