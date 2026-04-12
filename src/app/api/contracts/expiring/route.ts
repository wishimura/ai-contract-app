import { NextResponse } from 'next/server';
import sql from '@/lib/db';

export async function GET() {
  try {
    // Contracts expiring within 30 days
    const expiring = await sql`
      SELECT c.id, c.title, c.end_date, c.status, cu.name as customer_name
      FROM contracts c
      LEFT JOIN customers cu ON c.customer_id = cu.id
      WHERE c.end_date IS NOT NULL
        AND c.end_date <= CURRENT_DATE + INTERVAL '30 days'
        AND c.end_date >= CURRENT_DATE
        AND c.status != 'signed'
      ORDER BY c.end_date ASC
      LIMIT 10
    `;

    return NextResponse.json(expiring);
  } catch (error) {
    console.error('Error fetching expiring contracts:', error);
    return NextResponse.json({ error: '期限アラートの取得に失敗しました' }, { status: 500 });
  }
}
