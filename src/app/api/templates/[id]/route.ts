import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const result = await sql`SELECT * FROM templates WHERE id = ${id}`;
    if (result.length === 0) {
      return NextResponse.json({ error: 'テンプレートが見つかりません' }, { status: 404 });
    }
    return NextResponse.json(result[0]);
  } catch (error) {
    console.error('Error fetching template:', error);
    return NextResponse.json({ error: 'テンプレートの取得に失敗しました' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const body = await request.json();
    const { name, content } = body;

    const result = await sql`
      UPDATE templates
      SET name = ${name}, content = ${content}, updated_at = NOW()
      WHERE id = ${id}
      RETURNING *
    `;

    if (result.length === 0) {
      return NextResponse.json({ error: 'テンプレートが見つかりません' }, { status: 404 });
    }
    return NextResponse.json(result[0]);
  } catch (error) {
    console.error('Error updating template:', error);
    return NextResponse.json({ error: 'テンプレートの更新に失敗しました' }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    // Check if any contracts reference this template
    const contracts = await sql`SELECT COUNT(*) as count FROM contracts WHERE template_id = ${id}`;
    if (Number(contracts[0].count) > 0) {
      return NextResponse.json(
        { error: 'このテンプレートは契約で使用されているため削除できません' },
        { status: 400 }
      );
    }

    await sql`DELETE FROM templates WHERE id = ${id}`;
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting template:', error);
    return NextResponse.json({ error: 'テンプレートの削除に失敗しました' }, { status: 500 });
  }
}
