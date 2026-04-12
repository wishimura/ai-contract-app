import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const result = await sql`SELECT * FROM customers WHERE id = ${id}`;
    if (result.length === 0) {
      return NextResponse.json({ error: '顧客が見つかりません' }, { status: 404 });
    }
    return NextResponse.json(result[0]);
  } catch (error) {
    console.error('Error fetching customer:', error);
    return NextResponse.json({ error: '顧客の取得に失敗しました' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const body = await request.json();
    const { name, contact_person, email, address, customer_type, representative } = body;

    const result = await sql`
      UPDATE customers
      SET name = ${name}, contact_person = ${contact_person}, email = ${email},
          address = ${address}, customer_type = ${customer_type},
          representative = ${representative || null}, updated_at = NOW()
      WHERE id = ${id}
      RETURNING *
    `;

    if (result.length === 0) {
      return NextResponse.json({ error: '顧客が見つかりません' }, { status: 404 });
    }
    return NextResponse.json(result[0]);
  } catch (error) {
    console.error('Error updating customer:', error);
    return NextResponse.json({ error: '顧客の更新に失敗しました' }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const contracts = await sql`SELECT COUNT(*) as count FROM contracts WHERE customer_id = ${id}`;
    if (Number(contracts[0].count) > 0) {
      return NextResponse.json(
        { error: 'この顧客には契約が紐づいているため削除できません' },
        { status: 400 }
      );
    }
    await sql`DELETE FROM customers WHERE id = ${id}`;
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting customer:', error);
    return NextResponse.json({ error: '顧客の削除に失敗しました' }, { status: 500 });
  }
}
