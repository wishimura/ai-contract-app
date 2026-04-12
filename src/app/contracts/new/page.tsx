"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

interface Customer {
  id: number;
  name: string;
}

interface Template {
  id: number;
  name: string;
  type: string;
}

export default function NewContractPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-64">読み込み中...</div>}>
      <NewContractForm />
    </Suspense>
  );
}

function NewContractForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    customer_id: searchParams.get("customer_id") || "",
    template_id: "",
    type: "basic",
    title: "",
    amount: "",
    start_date: "",
    end_date: "",
    payment_terms: "月末締め翌月末払い",
    notes: "",
  });

  useEffect(() => {
    fetch("/api/customers")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setCustomers(data);
      });
    fetch("/api/templates")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setTemplates(data);
      });
  }, []);

  // Auto-select template when type changes
  useEffect(() => {
    const matching = templates.find((t) => t.type === form.type);
    if (matching) {
      setForm((prev) => ({ ...prev, template_id: String(matching.id) }));
    }
  }, [form.type, templates]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch("/api/contracts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          customer_id: Number(form.customer_id),
          template_id: Number(form.template_id),
          amount: form.amount ? Number(form.amount) : null,
        }),
      });

      if (res.ok) {
        const contract = await res.json();
        router.push(`/contracts/${contract.id}`);
      } else {
        const data = await res.json();
        alert(data.error || "契約の作成に失敗しました");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto md:mx-0">
      <h1 className="text-xl md:text-2xl font-bold tracking-tight mb-4 md:mb-6">新規契約作成</h1>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 md:p-6 space-y-4 md:space-y-5"
      >
        <div>
          <label className="block text-sm font-medium mb-1">顧客 *</label>
          <select
            required
            value={form.customer_id}
            onChange={(e) => setForm({ ...form, customer_id: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
          >
            <option value="">選択してください</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {customers.length === 0 && (
            <p className="text-sm text-amber-600 mt-1">
              先に顧客を登録してください
            </p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">契約種別 *</label>
          <div className="flex gap-4">
            <label className="flex items-center gap-2">
              <input
                type="radio"
                value="basic"
                checked={form.type === "basic"}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
              />
              基本契約
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                value="individual"
                checked={form.type === "individual"}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
              />
              個別契約
            </label>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">テンプレート *</label>
          <select
            required
            value={form.template_id}
            onChange={(e) => setForm({ ...form, template_id: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
          >
            <option value="">選択してください</option>
            {templates
              .filter((t) => t.type === form.type)
              .map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">案件名 *</label>
          <input
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="例：Webシステム開発業務委託"
            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
          />
        </div>

        <div>
          <div>
            <label className="block text-sm font-medium mb-1">金額（円）</label>
            <input
              type="number"
              min="0"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              placeholder="1000000"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">開始日</label>
            <input
              type="date"
              value={form.start_date}
              onChange={(e) => setForm({ ...form, start_date: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">終了日</label>
            <input
              type="date"
              value={form.end_date}
              onChange={(e) => setForm({ ...form, end_date: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">支払条件</label>
          <input
            value={form.payment_terms}
            onChange={(e) => setForm({ ...form, payment_terms: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">備考・特記事項</label>
          <textarea
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            rows={3}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
          />
        </div>

        <div className="flex gap-3 justify-end pt-2">
          <button
            type="button"
            onClick={() => router.back()}
            className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            キャンセル
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-50"
          >
            {loading ? "作成中..." : "契約を作成"}
          </button>
        </div>
      </form>
    </div>
  );
}
