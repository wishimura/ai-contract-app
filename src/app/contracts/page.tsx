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
  draft: "bg-gray-100 text-gray-700",
  ready: "bg-yellow-100 text-yellow-700",
  sent: "bg-blue-100 text-blue-700",
  signed: "bg-green-100 text-green-700",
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
      });
  }, [statusFilter, search]);

  const formatAmount = (amount: number | null) => {
    if (!amount) return "-";
    return `¥${Number(amount).toLocaleString()}`;
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">契約一覧</h1>
        <Link
          href="/contracts/new"
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
        >
          + 新規契約作成
        </Link>
      </div>

      {/* Filters */}
      <div className="flex gap-4 mb-4">
        <input
          type="text"
          placeholder="案件名で検索..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 max-w-md px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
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

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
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
                      className="font-medium text-blue-600 hover:text-blue-800"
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
