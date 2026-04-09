import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const status = searchParams.get('status');
  const customerId = searchParams.get('customer_id');
  const search = searchParams.get('search') || '';

  try {
    let contracts;

    if (status && customerId) {
      contracts = await sql`
        SELECT c.*, cu.name as customer_name
        FROM contracts c
        LEFT JOIN customers cu ON c.customer_id = cu.id
        WHERE c.status = ${status} AND c.customer_id = ${customerId}
        AND c.title ILIKE ${'%' + search + '%'}
        ORDER BY c.created_at DESC
      `;
    } else if (status) {
      contracts = await sql`
        SELECT c.*, cu.name as customer_name
        FROM contracts c
        LEFT JOIN customers cu ON c.customer_id = cu.id
        WHERE c.status = ${status}
        AND c.title ILIKE ${'%' + search + '%'}
        ORDER BY c.created_at DESC
      `;
    } else if (customerId) {
      contracts = await sql`
        SELECT c.*, cu.name as customer_name
        FROM contracts c
        LEFT JOIN customers cu ON c.customer_id = cu.id
        WHERE c.customer_id = ${customerId}
        AND c.title ILIKE ${'%' + search + '%'}
        ORDER BY c.created_at DESC
      `;
    } else {
      contracts = await sql`
        SELECT c.*, cu.name as customer_name
        FROM contracts c
        LEFT JOIN customers cu ON c.customer_id = cu.id
        WHERE c.title ILIKE ${'%' + search + '%'}
        ORDER BY c.created_at DESC
      `;
    }

    return NextResponse.json(contracts);
  } catch (error) {
    console.error('Error fetching contracts:', error);
    return NextResponse.json({ error: '契約一覧の取得に失敗しました' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { customer_id, template_id, type, title, amount, start_date, end_date, payment_terms, notes } = body;

    const result = await sql`
      INSERT INTO contracts (customer_id, template_id, type, title, amount, start_date, end_date, payment_terms, notes)
      VALUES (${customer_id}, ${template_id}, ${type}, ${title}, ${amount}, ${start_date}, ${end_date}, ${payment_terms}, ${notes})
      RETURNING *
    `;

    // Record history
    await sql`
      INSERT INTO contract_history (contract_id, action, details)
      VALUES (${result[0].id}, 'created', '契約書を作成しました')
    `;

    return NextResponse.json(result[0], { status: 201 });
  } catch (error) {
    console.error('Error creating contract:', error);
    return NextResponse.json({ error: '契約の作成に失敗しました' }, { status: 500 });
  }
}
