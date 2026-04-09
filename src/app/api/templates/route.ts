import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';

export async function GET() {
  try {
    const templates = await sql`SELECT * FROM templates WHERE is_active = true ORDER BY type, version DESC`;
    return NextResponse.json(templates);
  } catch (error) {
    console.error('Error fetching templates:', error);
    return NextResponse.json({ error: 'テンプレートの取得に失敗しました' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, type, content } = body;

    // Get current max version for this type
    const maxVersion = await sql`
      SELECT COALESCE(MAX(version), 0) as max_version FROM templates WHERE type = ${type}
    `;

    const result = await sql`
      INSERT INTO templates (name, type, content, version)
      VALUES (${name}, ${type}, ${content}, ${Number(maxVersion[0].max_version) + 1})
      RETURNING *
    `;

    return NextResponse.json(result[0], { status: 201 });
  } catch (error) {
    console.error('Error creating template:', error);
    return NextResponse.json({ error: 'テンプレートの作成に失敗しました' }, { status: 500 });
  }
}
