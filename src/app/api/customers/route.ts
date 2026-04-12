import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const search = searchParams.get('search') || '';

  try {
    let customers;
    if (search) {
      customers = await sql`
        SELECT * FROM customers
        WHERE name ILIKE ${'%' + search + '%'} OR email ILIKE ${'%' + search + '%'}
        ORDER BY created_at DESC
      `;
    } else {
      customers = await sql`SELECT * FROM customers ORDER BY created_at DESC`;
    }
    return NextResponse.json(customers);
  } catch (error) {
    console.error('Error fetching customers:', error);
    return NextResponse.json({ error: '顧客一覧の取得に失敗しました' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, contact_person, email, address, customer_type, representative } = body;

    const result = await sql`
      INSERT INTO customers (name, contact_person, email, address, customer_type, representative)
      VALUES (${name}, ${contact_person}, ${email}, ${address}, ${customer_type || 'corporate'}, ${representative || null})
      RETURNING *
    `;

    return NextResponse.json(result[0], { status: 201 });
  } catch (error) {
    console.error('Error creating customer:', error);
    return NextResponse.json({ error: '顧客の作成に失敗しました' }, { status: 500 });
  }
}
