"use client";

import { useEffect, useState } from "react";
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

export default function ContractsPage() {
  const [contracts, setContracts] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const params = new URLSearchParams();
    if (statusFilter) params.set("status", statusFilter);
    if (search) params.set("search", search);
    fetch(`/api/contracts?${params}`)
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setContracts(data);
      })
      .catch(() => {});
  }, [statusFilter, search]);

  const formatAmount = (amount: number | null) => {
    if (!amount) return "-";
    return `¥${Number(amount).toLocaleString()}`;
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4 md:mb-6">
        <h1 className="text-xl md:text-2xl font-bold tracking-tight">契約一覧</h1>
        <div className="flex gap-2">
          <a
            href="/api/contracts/export"
            className="border border-slate-300 bg-white px-3 py-2 text-sm rounded-lg hover:bg-slate-50 hidden sm:inline-flex items-center"
          >
            CSV出力
          </a>
          <Link
            href="/contracts/new"
            className="bg-slate-900 text-white px-3 py-2 text-sm md:px-4 md:text-base rounded-lg hover:bg-slate-800"
          >
            + 新規契約
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 mb-4">
        <input
          type="text"
          placeholder="案件名で検索..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 md:max-w-md px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 border border-slate-300 rounded-lg"
        >
          <option value="">すべてのステータス</option>
          <option value="draft">作成中</option>
          <option value="ready">送付前</option>
          <option value="sent">送付済み</option>
          <option value="signed">締結済み</option>
        </select>
      </div>

      {/* Mobile: Card layout */}
      <div className="md:hidden space-y-3">
        {contracts.length === 0 ? (
          <p className="text-center text-slate-400 py-8">契約がありません</p>
        ) : (
          contracts.map((c) => (
            <Link
              key={c.id}
              href={`/contracts/${c.id}`}
              className="block bg-white rounded-xl shadow-sm border border-slate-200 p-4 active:bg-slate-50"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-medium text-slate-900 truncate">{c.title}</p>
                  <p className="text-sm text-slate-500 mt-0.5">{c.customer_name}</p>
                </div>
                <span
                  className={`px-2 py-1 rounded-full text-xs font-medium shrink-0 ${statusColors[c.status] || ""}`}
                >
                  {statusLabels[c.status] || c.status}
                </span>
              </div>
              <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100 text-sm">
                <span className="text-slate-500">
                  {c.type === "basic" ? "基本契約" : "個別契約"}
                </span>
                <span className="font-mono">{formatAmount(c.amount)}</span>
                <span className="text-slate-400">
                  {new Date(c.created_at).toLocaleDateString("ja-JP")}
                </span>
              </div>
            </Link>
          ))
        )}
      </div>

      {/* Desktop: Table */}
      <div className="hidden md:block bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="w-full">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="text-left px-4 py-3 text-sm font-medium text-slate-600">案件名</th>
              <th className="text-left px-4 py-3 text-sm font-medium text-slate-600">顧客</th>
              <th className="text-left px-4 py-3 text-sm font-medium text-slate-600">種別</th>
              <th className="text-right px-4 py-3 text-sm font-medium text-slate-600">金額</th>
              <th className="text-left px-4 py-3 text-sm font-medium text-slate-600">ステータス</th>
              <th className="text-left px-4 py-3 text-sm font-medium text-slate-600">作成日</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {contracts.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                  契約がありません
                </td>
              </tr>
            ) : (
              contracts.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <Link
                      href={`/contracts/${c.id}`}
                      className="font-medium text-slate-900 hover:text-slate-600"
                    >
                      {c.title}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{c.customer_name}</td>
                  <td className="px-4 py-3">
                    <span className="text-xs">
                      {c.type === "basic" ? "基本契約" : "個別契約"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-sm">
                    {formatAmount(c.amount)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[c.status] || ""}`}
                    >
                      {statusLabels[c.status] || c.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-500">
                    {new Date(c.created_at).toLocaleDateString("ja-JP")}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
