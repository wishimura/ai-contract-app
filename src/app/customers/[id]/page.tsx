"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";

const statusLabels: Record<string, string> = {
  draft: "作成中",
  ready: "送付前",
  sent: "送付済み",
  signed: "締結済み",
};

const statusColors: Record<string, string> = {
  draft: "bg-slate-100 text-slate-600 border border-slate-200",
  ready: "bg-amber-50 text-amber-700 border border-amber-200",
  sent: "bg-sky-50 text-sky-700 border border-sky-200",
  signed: "bg-emerald-50 text-emerald-700 border border-emerald-200",
};

export default function CustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [customer, setCustomer] = useState<any>(null);
  const [contracts, setContracts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch(`/api/customers/${id}`).then((r) => r.json()),
      fetch(`/api/contracts?customer_id=${id}`).then((r) => r.json()),
    ])
      .then(([cust, cont]) => {
        setCustomer(cust);
        if (Array.isArray(cont)) setContracts(cont);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <div className="flex items-center justify-center h-64">読み込み中...</div>;
  }

  if (!customer || customer.error) {
    return (
      <div className="text-center py-12">
        <p className="text-red-600 mb-4">顧客が見つかりません</p>
        <Link href="/customers" className="text-slate-700 hover:text-slate-900 underline">
          ← 顧客一覧に戻る
        </Link>
      </div>
    );
  }

  const formatAmount = (amount: number | null) => {
    if (!amount) return "-";
    return `¥${Number(amount).toLocaleString()}`;
  };

  return (
    <div>
      <Link href="/customers" className="text-sm text-slate-500 hover:text-slate-900 mb-1 inline-block">
        ← 顧客一覧に戻る
      </Link>
      <div className="flex items-start justify-between gap-3 mb-6">
        <div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight">{customer.name}</h1>
          <span
            className={`inline-block mt-1 px-2 py-0.5 rounded text-xs ${
              customer.customer_type === "corporate"
                ? "bg-slate-100 text-slate-700 border border-slate-200"
                : "bg-indigo-50 text-indigo-700 border border-indigo-200"
            }`}
          >
            {customer.customer_type === "corporate" ? "法人" : "個人"}
          </span>
        </div>
        <Link
          href={`/contracts/new?customer_id=${id}`}
          className="bg-slate-900 text-white px-3 py-2 text-sm rounded-lg hover:bg-slate-800 shrink-0"
        >
          + 契約作成
        </Link>
      </div>

      {/* Customer info */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 md:p-6 mb-6">
        <h2 className="text-lg font-semibold mb-3">顧客情報</h2>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {customer.representative && (
            <div>
              <dt className="text-sm text-slate-500">代表者</dt>
              <dd className="font-medium">{customer.representative}</dd>
            </div>
          )}
          {customer.contact_person && (
            <div>
              <dt className="text-sm text-slate-500">担当者</dt>
              <dd className="font-medium">{customer.contact_person}</dd>
            </div>
          )}
          {customer.email && (
            <div>
              <dt className="text-sm text-slate-500">メール</dt>
              <dd className="font-medium">{customer.email}</dd>
            </div>
          )}
          {customer.address && (
            <div className="sm:col-span-2">
              <dt className="text-sm text-slate-500">住所</dt>
              <dd className="font-medium">{customer.address}</dd>
            </div>
          )}
        </dl>
      </div>

      {/* Contracts list */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200">
        <div className="p-4 md:p-5 border-b border-slate-200">
          <h2 className="text-base md:text-lg font-semibold">
            契約一覧（{contracts.length}件）
          </h2>
        </div>
        <div className="divide-y divide-slate-100">
          {contracts.length === 0 ? (
            <p className="p-5 text-slate-400">契約がありません</p>
          ) : (
            contracts.map((c) => (
              <Link
                key={c.id}
                href={`/contracts/${c.id}`}
                className="flex items-center justify-between p-3 md:p-4 hover:bg-slate-50 transition-colors"
              >
                <div className="min-w-0">
                  <p className="font-medium text-sm md:text-base text-slate-900 truncate">
                    {c.title}
                  </p>
                  <div className="flex gap-3 mt-1 text-xs text-slate-500">
                    <span>{c.type === "basic" ? "基本契約" : "個別契約"}</span>
                    <span className="font-mono">{formatAmount(c.amount)}</span>
                  </div>
                </div>
                <span
                  className={`px-2 py-1 rounded-full text-xs font-medium shrink-0 ${statusColors[c.status] || ""}`}
                >
                  {statusLabels[c.status] || c.status}
                </span>
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
