import { NextRequest, NextResponse } from 'next/server';
import mammoth from 'mammoth';
import { preprocessDocxNumbering } from '@/lib/docx-numbering';

export const maxDuration = 30;
export const runtime = 'nodejs';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function wrapInTemplate(innerHtml: string): string {
  return `<div style="font-family: 'Noto Sans JP', sans-serif; max-width: 800px; margin: 0 auto; padding: 40px; line-height: 1.8;">
<style>
  p { margin: 0.3em 0; }
  p:empty { min-height: 1em; }
  h1, h2, h3 { margin: 1.2em 0 0.4em 0; font-weight: bold; }
  h1 { font-size: 1.4em; }
  h2 { font-size: 1.2em; }
  h3 { font-size: 1.1em; }
  ol { list-style-type: decimal; padding-left: 2em; margin: 0.5em 0; }
  ul { list-style-type: disc; padding-left: 2em; margin: 0.5em 0; }
  li { margin: 0.2em 0; }
</style>
${innerHtml}
</div>`;
}

function textToHtml(text: string): string {
  return text
    .split(/\n\s*\n/)
    .filter((p) => p.trim())
    .map((p) => `<p>${escapeHtml(p.trim()).replace(/\n/g, '<br>')}</p>`)
    .join('\n');
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file');

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: 'ファイルが指定されていません' }, { status: 400 });
    }

    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: 'ファイルサイズが大きすぎます (上限10MB)' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const fileName = file.name.toLowerCase();

    let html = '';
    let warnings: string[] = [];

    if (fileName.endsWith('.docx')) {
      // Pre-process: inject Word auto-numbering (e.g. 第1条) as literal text
      const processedBuffer = await preprocessDocxNumbering(buffer);
      const result = await mammoth.convertToHtml(
        { buffer: processedBuffer },
        {
          styleMap: [
            // Headings (English)
            "p[style-name='Heading 1'] => h1:fresh",
            "p[style-name='Heading 2'] => h2:fresh",
            "p[style-name='Heading 3'] => h3:fresh",
            // Headings (Japanese)
            "p[style-name='見出し 1'] => h1:fresh",
            "p[style-name='見出し 2'] => h2:fresh",
            "p[style-name='見出し 3'] => h3:fresh",
            // Numbered lists
            "p[style-name='List Number'] => ol > li:fresh",
            "p[style-name='List Number 2'] => ol > li:fresh",
            "p[style-name='List Number 3'] => ol > li:fresh",
            "p[style-name='箇条書き番号'] => ol > li:fresh",
            // Bullet lists
            "p[style-name='List Bullet'] => ul > li:fresh",
            "p[style-name='List Bullet 2'] => ul > li:fresh",
            "p[style-name='List Bullet 3'] => ul > li:fresh",
            "p[style-name='箇条書き'] => ul > li:fresh",
          ],
        }
      );
      html = wrapInTemplate(result.value);
      warnings = result.messages.map((m) => m.message);
    } else if (fileName.endsWith('.doc')) {
      return NextResponse.json(
        { error: '.doc形式は非対応です。Wordで.docxに変換してからアップロードしてください' },
        { status: 400 }
      );
    } else if (fileName.endsWith('.pdf')) {
      const { extractText, getDocumentProxy } = await import('unpdf');
      const pdf = await getDocumentProxy(new Uint8Array(buffer));
      const { text } = await extractText(pdf, { mergePages: true });
      html = wrapInTemplate(textToHtml(text));
    } else if (fileName.endsWith('.html') || fileName.endsWith('.htm')) {
      const content = buffer.toString('utf-8');
      const bodyMatch = content.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
      html = bodyMatch ? wrapInTemplate(bodyMatch[1]) : content;
    } else if (fileName.endsWith('.txt')) {
      const text = buffer.toString('utf-8');
      html = wrapInTemplate(textToHtml(text));
    } else {
      return NextResponse.json(
        { error: '対応していないファイル形式です (.docx / .pdf / .html / .txt)' },
        { status: 400 }
      );
    }

    return NextResponse.json({ html, fileName: file.name, warnings });
  } catch (error) {
    console.error('Template import error:', error);
    return NextResponse.json(
      { error: 'ファイルの読み込みに失敗しました: ' + (error instanceof Error ? error.message : String(error)) },
      { status: 500 }
    );
  }
}
