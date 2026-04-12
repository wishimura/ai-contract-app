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

export default function Dashboard() {
  const [stats, setStats] = useState<{
    totalCustomers: number;
    totalContracts: number;
    byStatus: { status: string; count: number }[];
  } | null>(null);
  const [recentContracts, setRecentContracts] = useState<any[]>([]);

  useEffect(() => {
    Promise.all([
      fetch("/api/customers").then((r) => r.json()),
      fetch("/api/contracts").then((r) => r.json()),
    ]).then(([customers, contracts]) => {
      const byStatus = ["draft", "ready", "sent", "signed"].map((s) => ({
        status: s,
        count: Array.isArray(contracts)
          ? contracts.filter((c: any) => c.status === s).length
          : 0,
      }));
      setStats({
        totalCustomers: Array.isArray(customers) ? customers.length : 0,
        totalContracts: Array.isArray(contracts) ? contracts.length : 0,
        byStatus,
      });
      setRecentContracts(
        Array.isArray(contracts) ? contracts.slice(0, 5) : []
      );
    }).catch(() => {});
  }, []);

  return (
    <div>
      <div className="flex items-center justify-between mb-4 md:mb-6">
        <h1 className="text-xl md:text-2xl font-bold">ダッシュボード</h1>
        <Link
          href="/contracts/new"
          className="bg-blue-600 text-white px-3 py-2 text-sm md:px-4 md:text-base rounded-lg hover:bg-blue-700 transition-colors"
        >
          + 新規契約
        </Link>
      </div>

      <div className="grid grid-cols-3 md:grid-cols-6 gap-2 md:gap-4 mb-6 md:mb-8">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-3 md:p-5">
          <p className="text-xs md:text-sm text-slate-500">顧客数</p>
          <p className="text-2xl md:text-3xl font-bold mt-1">{stats?.totalCustomers ?? "-"}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-3 md:p-5">
          <p className="text-xs md:text-sm text-slate-500">契約総数</p>
          <p className="text-2xl md:text-3xl font-bold mt-1">{stats?.totalContracts ?? "-"}</p>
        </div>
        {stats?.byStatus.map((s) => (
          <div key={s.status} className="bg-white rounded-xl shadow-sm border border-slate-200 p-3 md:p-5">
            <p className="text-xs md:text-sm text-slate-500">{statusLabels[s.status]}</p>
            <p className="text-2xl md:text-3xl font-bold mt-1">{s.count}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200">
        <div className="p-5 border-b border-slate-200">
          <h2 className="text-lg font-semibold">最近の契約</h2>
        </div>
        <div className="divide-y divide-slate-100">
          {recentContracts.length === 0 ? (
            <p className="p-5 text-slate-400">契約がまだありません</p>
          ) : (
            recentContracts.map((c) => (
              <Link
                key={c.id}
                href={`/contracts/${c.id}`}
                className="flex items-center justify-between p-4 hover:bg-slate-50 transition-colors"
              >
                <div>
                  <p className="font-medium">{c.title}</p>
                  <p className="text-sm text-slate-500">{c.customer_name}</p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-medium ${statusColors[c.status] || ""}`}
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
