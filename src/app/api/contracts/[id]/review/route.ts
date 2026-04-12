import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import sql from '@/lib/db';

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function POST(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const result = await sql`
      SELECT c.*, cu.name as customer_name
      FROM contracts c
      LEFT JOIN customers cu ON c.customer_id = cu.id
      WHERE c.id = ${id}
    `;

    if (result.length === 0) {
      return NextResponse.json({ error: '契約が見つかりません' }, { status: 404 });
    }

    const contract = result[0];

    if (!contract.generated_html) {
      return NextResponse.json({ error: '先に契約書を生成してください' }, { status: 400 });
    }

    // Strip HTML tags for AI review
    const textContent = (contract.generated_html as string).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 2048,
      messages: [
        {
          role: 'user',
          content: `あなたは日本の契約書レビューの専門家です。以下の契約書をレビューし、以下の観点で分析してください。

## レビュー観点
1. **リスク分析**: 契約上のリスクがないか
2. **抜け漏れチェック**: 重要な条項が漏れていないか
3. **改善提案**: より良い表現や追加すべき条項

## 契約情報
- 顧客名: ${contract.customer_name}
- 契約種別: ${contract.type === 'basic' ? '基本契約' : '個別契約'}
- 案件名: ${contract.title}
- 金額: ${contract.amount ? Number(contract.amount).toLocaleString() + '円' : '未設定'}

## 契約書本文
${textContent}

日本語でレビュー結果を出力してください。マークダウン形式で、見出し・箇条書きを使ってわかりやすくまとめてください。`,
        },
      ],
    });

    const reviewText = message.content?.[0]?.type === 'text' ? message.content[0].text : '';

    // Save review result
    await sql`
      UPDATE contracts SET ai_review = ${reviewText}, updated_at = NOW() WHERE id = ${id}
    `;

    await sql`
      INSERT INTO contract_history (contract_id, action, details)
      VALUES (${id}, 'ai_review', 'AIレビューを実施しました')
    `;

    return NextResponse.json({ review: reviewText });
  } catch (error) {
    console.error('Error reviewing contract:', error);
    return NextResponse.json({ error: 'AIレビューに失敗しました' }, { status: 500 });
  }
}
