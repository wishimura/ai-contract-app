import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';

export async function POST(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    // Fetch contract with customer and template
    const result = await sql`
      SELECT c.*, cu.name as customer_name, cu.address as customer_address,
             cu.representative as customer_representative,
             t.content as template_content
      FROM contracts c
      LEFT JOIN customers cu ON c.customer_id = cu.id
      LEFT JOIN templates t ON c.template_id = t.id
      WHERE c.id = ${id}
    `;

    if (result.length === 0) {
      return NextResponse.json({ error: '契約が見つかりません' }, { status: 404 });
    }

    const contract = result[0];
    if (!contract.template_content) {
      return NextResponse.json({ error: 'テンプレートが設定されていません' }, { status: 400 });
    }

    // Replace variables in template
    const formatDate = (dateStr: string | null) => {
      if (!dateStr) return '';
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return '';
      return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
    };

    const escapeHtml = (text: string) =>
      text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    const formatAmount = (amount: number | null) => {
      if (!amount) return '';
      return Number(amount).toLocaleString('ja-JP');
    };

    let html = contract.template_content as string;
    html = html.replace(/\{\{customer_name\}\}/g, contract.customer_name || '');
    html = html.replace(/\{\{customer_representative\}\}/g, contract.customer_representative || '');
    html = html.replace(/\{\{customer_address\}\}/g, contract.customer_address || '');
    html = html.replace(/\{\{company_name\}\}/g, '当社');
    html = html.replace(/\{\{title\}\}/g, contract.title || '');
    html = html.replace(/\{\{amount\}\}/g, formatAmount(contract.amount));
    html = html.replace(/\{\{start_date\}\}/g, formatDate(contract.start_date));
    html = html.replace(/\{\{end_date\}\}/g, formatDate(contract.end_date));
    html = html.replace(/\{\{payment_terms\}\}/g, contract.payment_terms || '');
    html = html.replace(/\{\{contract_date\}\}/g, formatDate(new Date().toISOString()));
    html = html.replace(/\{\{notes\}\}/g, contract.notes ? `<h2>特記事項</h2><p>${escapeHtml(contract.notes)}</p>` : '');

    // Save generated HTML
    await sql`
      UPDATE contracts SET generated_html = ${html}, updated_at = NOW() WHERE id = ${id}
    `;

    await sql`
      INSERT INTO contract_history (contract_id, action, details)
      VALUES (${id}, 'generated', '契約書を生成しました')
    `;

    return NextResponse.json({ html });
  } catch (error) {
    console.error('Error generating contract:', error);
    return NextResponse.json({ error: '契約書の生成に失敗しました' }, { status: 500 });
  }
}
