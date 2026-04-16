import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';

export const maxDuration = 30;
export const runtime = 'nodejs';

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const result = await sql`SELECT * FROM templates WHERE id = ${id}`;

    if (result.length === 0) {
      return NextResponse.json({ error: 'テンプレートが見つかりません' }, { status: 404 });
    }

    const template = result[0];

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
<body>${template.content}</body>
</html>`;

    const docxBuffer = (await HTMLtoDOCX(fullHtml, undefined, {
      table: { row: { cantSplit: true } },
      footer: false,
      pageNumber: false,
      orientation: 'portrait',
      margins: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
    })) as Buffer;

    const fileName = `${template.name}.docx`;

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
