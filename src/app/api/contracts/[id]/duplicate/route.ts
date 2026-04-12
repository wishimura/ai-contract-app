import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';

export async function POST(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const result = await sql`
      SELECT * FROM contracts WHERE id = ${id}
    `;

    if (result.length === 0) {
      return NextResponse.json({ error: '契約が見つかりません' }, { status: 404 });
    }

    const original = result[0];

    const copy = await sql`
      INSERT INTO contracts (customer_id, template_id, type, title, amount, start_date, end_date, payment_terms, notes)
      VALUES (${original.customer_id}, ${original.template_id}, ${original.type},
              ${original.title + '（コピー）'}, ${original.amount},
              ${original.start_date}, ${original.end_date},
              ${original.payment_terms}, ${original.notes})
      RETURNING *
    `;

    await sql`
      INSERT INTO contract_history (contract_id, action, details)
      VALUES (${copy[0].id}, 'created', ${`契約ID:${id}から複製しました`})
    `;

    return NextResponse.json(copy[0], { status: 201 });
  } catch (error) {
    console.error('Error duplicating contract:', error);
    return NextResponse.json({ error: '契約の複製に失敗しました' }, { status: 500 });
  }
}
