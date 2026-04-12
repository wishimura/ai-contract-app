import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL!);

export default sql;

export async function initializeDatabase() {
  await sql`
    CREATE TABLE IF NOT EXISTS customers (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      contact_person VARCHAR(255),
      email VARCHAR(255),
      address TEXT,
      customer_type VARCHAR(20) DEFAULT 'corporate' CHECK (customer_type IN ('corporate', 'individual')),
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    )
  `;

  // Migration: add representative column (代表者役職と氏名) if not exists
  await sql`
    ALTER TABLE customers ADD COLUMN IF NOT EXISTS representative VARCHAR(255)
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS templates (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      type VARCHAR(20) NOT NULL CHECK (type IN ('basic', 'individual')),
      content TEXT NOT NULL,
      version INTEGER DEFAULT 1,
      is_active BOOLEAN DEFAULT true,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS contracts (
      id SERIAL PRIMARY KEY,
      customer_id INTEGER REFERENCES customers(id),
      template_id INTEGER REFERENCES templates(id),
      type VARCHAR(20) NOT NULL CHECK (type IN ('basic', 'individual')),
      title VARCHAR(255) NOT NULL,
      amount BIGINT,
      start_date DATE,
      end_date DATE,
      payment_terms TEXT,
      notes TEXT,
      generated_html TEXT,
      status VARCHAR(20) DEFAULT 'draft' CHECK (status IN ('draft', 'ready', 'sent', 'signed')),
      ai_review TEXT,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS contract_history (
      id SERIAL PRIMARY KEY,
      contract_id INTEGER REFERENCES contracts(id),
      action VARCHAR(50) NOT NULL,
      details TEXT,
      created_at TIMESTAMP DEFAULT NOW()
    )
  `;

  // Seed default templates if none exist
  const templates = await sql`SELECT COUNT(*) as count FROM templates`;
  if (Number(templates[0].count) === 0) {
    await sql`
      INSERT INTO templates (name, type, content) VALUES
      ('基本契約書テンプレート', 'basic', ${DEFAULT_BASIC_TEMPLATE}),
      ('個別契約書テンプレート', 'individual', ${DEFAULT_INDIVIDUAL_TEMPLATE})
    `;
  }
}

const DEFAULT_BASIC_TEMPLATE = `<div style="font-family: 'Noto Sans JP', sans-serif; max-width: 800px; margin: 0 auto; padding: 40px; line-height: 1.8;">
  <h1 style="text-align: center; border-bottom: 2px solid #333; padding-bottom: 10px;">基本契約書</h1>

  <p style="text-align: right;">契約日：{{contract_date}}</p>

  <p>{{customer_name}}（以下「甲」という）と {{company_name}}（以下「乙」という）は、以下の通り基本契約を締結する。</p>

  <h2>第1条（目的）</h2>
  <p>本契約は、甲乙間における {{title}} に関する基本的な取引条件を定めることを目的とする。</p>

  <h2>第2条（契約期間）</h2>
  <p>本契約の有効期間は、{{start_date}} から {{end_date}} までとする。</p>

  <h2>第3条（取引金額）</h2>
  <p>本契約に基づく取引金額は、{{amount}}円（税別）とする。</p>

  <h2>第4条（支払条件）</h2>
  <p>{{payment_terms}}</p>

  <h2>第5条（秘密保持）</h2>
  <p>甲および乙は、本契約に関連して知り得た相手方の秘密情報を、相手方の事前の書面による同意なく第三者に開示してはならない。</p>

  <h2>第6条（損害賠償）</h2>
  <p>甲または乙が本契約に違反し、相手方に損害を与えた場合、違反した当事者は相手方に対し、直接かつ通常の損害を賠償する責任を負う。</p>

  <h2>第7条（解約）</h2>
  <p>甲または乙は、相手方に対して30日前までに書面で通知することにより、本契約を解約することができる。</p>

  <h2>第8条（合意管轄）</h2>
  <p>本契約に関する紛争については、東京地方裁判所を第一審の専属的合意管轄裁判所とする。</p>

  {{notes}}

  <div style="margin-top: 60px; display: flex; justify-content: space-between;">
    <div style="width: 45%;">
      <p>甲：{{customer_name}}</p>
      <p>住所：{{customer_address}}</p>
      <div style="border-bottom: 1px solid #333; height: 40px; margin-top: 20px;"></div>
      <p>署名・押印</p>
    </div>
    <div style="width: 45%;">
      <p>乙：{{company_name}}</p>
      <div style="border-bottom: 1px solid #333; height: 40px; margin-top: 20px;"></div>
      <p>署名・押印</p>
    </div>
  </div>
</div>`;

const DEFAULT_INDIVIDUAL_TEMPLATE = `<div style="font-family: 'Noto Sans JP', sans-serif; max-width: 800px; margin: 0 auto; padding: 40px; line-height: 1.8;">
  <h1 style="text-align: center; border-bottom: 2px solid #333; padding-bottom: 10px;">個別契約書</h1>

  <p style="text-align: right;">契約日：{{contract_date}}</p>

  <p>{{customer_name}}（以下「甲」という）と {{company_name}}（以下「乙」という）は、基本契約に基づき、以下の通り個別契約を締結する。</p>

  <h2>第1条（業務内容）</h2>
  <p>本個別契約における業務内容は以下の通りとする。</p>
  <p>案件名：{{title}}</p>

  <h2>第2条（契約期間）</h2>
  <p>{{start_date}} から {{end_date}} までとする。</p>

  <h2>第3条（契約金額）</h2>
  <p>本個別契約の金額は、{{amount}}円（税別）とする。</p>

  <h2>第4条（支払条件）</h2>
  <p>{{payment_terms}}</p>

  <h2>第5条（納品物）</h2>
  <p>乙は、業務完了後速やかに成果物を甲に納品するものとする。</p>

  <h2>第6条（検収）</h2>
  <p>甲は、納品物受領後14日以内に検収を行い、合否を乙に通知するものとする。</p>

  {{notes}}

  <div style="margin-top: 60px; display: flex; justify-content: space-between;">
    <div style="width: 45%;">
      <p>甲：{{customer_name}}</p>
      <p>住所：{{customer_address}}</p>
      <div style="border-bottom: 1px solid #333; height: 40px; margin-top: 20px;"></div>
      <p>署名・押印</p>
    </div>
    <div style="width: 45%;">
      <p>乙：{{company_name}}</p>
      <div style="border-bottom: 1px solid #333; height: 40px; margin-top: 20px;"></div>
      <p>署名・押印</p>
    </div>
  </div>
</div>`;
