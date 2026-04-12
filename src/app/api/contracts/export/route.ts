import { NextResponse } from 'next/server';
import sql from '@/lib/db';

const statusLabels: Record<string, string> = {
  draft: '作成中',
  ready: '送付前',
  sent: '送付済み',
  signed: '締結済み',
};

export async function GET() {
  try {
    const contracts = await sql`
      SELECT c.*, cu.name as customer_name
      FROM contracts c
      LEFT JOIN customers cu ON c.customer_id = cu.id
      ORDER BY c.created_at DESC
    `;

    const header = ['ID', '案件名', '顧客名', '契約種別', '金額', '開始日', '終了日', '支払条件', 'ステータス', '作成日'];

    const rows = contracts.map((c) => [
      c.id,
      c.title,
      c.customer_name || '',
      c.type === 'basic' ? '基本契約' : '個別契約',
      c.amount || '',
      c.start_date ? new Date(c.start_date as string).toLocaleDateString('ja-JP') : '',
      c.end_date ? new Date(c.end_date as string).toLocaleDateString('ja-JP') : '',
      c.payment_terms || '',
      statusLabels[c.status as string] || c.status,
      new Date(c.created_at as string).toLocaleDateString('ja-JP'),
    ]);

    const escapeCsv = (val: unknown) => {
      const s = String(val ?? '');
      if (s.includes(',') || s.includes('"') || s.includes('\n')) {
        return `"${s.replace(/"/g, '""')}"`;
      }
      return s;
    };

    const bom = '\uFEFF';
    const csv = bom + [header, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\n');

    const now = new Date();
    const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;

    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(`契約一覧_${dateStr}.csv`)}`,
      },
    });
  } catch (error) {
    console.error('Error exporting contracts:', error);
    return NextResponse.json({ error: 'CSVエクスポートに失敗しました' }, { status: 500 });
  }
}
