import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';

export const maxDuration = 30;
export const runtime = 'nodejs';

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

    // html-to-docx is CommonJS, dynamic import for ESM compatibility
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const HTMLtoDOCX = (await import('html-to-docx')).default;

    const fullHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: 'Yu Mincho', 'MS Mincho', serif; font-size: 11pt; line-height: 1.8; }
    h1 { font-size: 16pt; }
    h2 { font-size: 13pt; margin-top: 1em; }
    h3 { font-size: 12pt; }
    p { margin: 0.3em 0; }
  </style>
</head>
<body>${contract.generated_html}</body>
</html>`;

    const docxBuffer = (await HTMLtoDOCX(fullHtml, undefined, {
      table: { row: { cantSplit: true } },
      footer: false,
      pageNumber: false,
      orientation: 'portrait',
      margins: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
    })) as Buffer;

    await sql`
      INSERT INTO contract_history (contract_id, action, details)
      VALUES (${id}, 'word_download', 'Wordをダウンロードしました')
    `;

    const now = new Date();
    const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
    const fileName = `契約書_${contract.customer_name || 'unknown'}_${dateStr}.docx`;

    return new NextResponse(new Uint8Array(docxBuffer), {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`,
      },
    });
  } catch (error) {
    console.error('Error generating Word:', error);
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { error: `Word生成に失敗しました: ${message}` },
      { status: 500 }
    );
  }
}
