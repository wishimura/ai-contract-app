import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const result = await sql`
      SELECT c.*, cu.name as customer_name, cu.address as customer_address,
             cu.email as customer_email, cu.contact_person,
             t.content as template_content
      FROM contracts c
      LEFT JOIN customers cu ON c.customer_id = cu.id
      LEFT JOIN templates t ON c.template_id = t.id
      WHERE c.id = ${id}
    `;

    if (result.length === 0) {
      return NextResponse.json({ error: '契約が見つかりません' }, { status: 404 });
    }

    // Get history
    const history = await sql`
      SELECT * FROM contract_history
      WHERE contract_id = ${id}
      ORDER BY created_at DESC
    `;

    return NextResponse.json({ ...result[0], history });
  } catch (error) {
    console.error('Error fetching contract:', error);
    return NextResponse.json({ error: '契約の取得に失敗しました' }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const existing = await sql`SELECT status FROM contracts WHERE id = ${id}`;
    if (existing.length === 0) {
      return NextResponse.json({ error: '契約が見つかりません' }, { status: 404 });
    }
    if (existing[0].status === 'signed') {
      return NextResponse.json(
        { error: '締結済みの契約は削除できません' },
        { status: 400 }
      );
    }

    await sql`DELETE FROM contract_history WHERE contract_id = ${id}`;
    await sql`DELETE FROM contracts WHERE id = ${id}`;
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting contract:', error);
    return NextResponse.json({ error: '契約の削除に失敗しました' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const body = await request.json();
    const { title, amount, start_date, end_date, payment_terms, notes, status, generated_html } = body;

    const result = await sql`
      UPDATE contracts
      SET title = COALESCE(${title}, title),
          amount = COALESCE(${amount}, amount),
          start_date = COALESCE(${start_date}, start_date),
          end_date = COALESCE(${end_date}, end_date),
          payment_terms = COALESCE(${payment_terms}, payment_terms),
          notes = COALESCE(${notes}, notes),
          status = COALESCE(${status}, status),
          generated_html = COALESCE(${generated_html}, generated_html),
          updated_at = NOW()
      WHERE id = ${id}
      RETURNING *
    `;

    if (result.length === 0) {
      return NextResponse.json({ error: '契約が見つかりません' }, { status: 404 });
    }

    // Record status change
    if (status) {
      const statusLabels: Record<string, string> = {
        draft: '作成中',
        ready: '送付前',
        sent: '送付済み',
        signed: '締結済み',
      };
      await sql`
        INSERT INTO contract_history (contract_id, action, details)
        VALUES (${id}, 'status_changed', ${`ステータスを「${statusLabels[status] || status}」に変更しました`})
      `;
    } else if (title || amount || start_date || end_date || payment_terms || notes) {
      await sql`
        INSERT INTO contract_history (contract_id, action, details)
        VALUES (${id}, 'updated', '契約内容を更新しました')
      `;
    }

    return NextResponse.json(result[0]);
  } catch (error) {
    console.error('Error updating contract:', error);
    return NextResponse.json({ error: '契約の更新に失敗しました' }, { status: 500 });
  }
}
