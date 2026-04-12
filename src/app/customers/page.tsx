"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface Customer {
  id: number;
  name: string;
  contact_person: string;
  email: string;
  address: string;
  customer_type: string;
  representative?: string;
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    contact_person: "",
    email: "",
    address: "",
    customer_type: "corporate",
    representative: "",
  });

  const fetchCustomers = () => {
    fetch(`/api/customers?search=${encodeURIComponent(search)}`)
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setCustomers(data);
      })
      .catch(() => {});
  };

  useEffect(() => {
    fetchCustomers();
  }, [search]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editingId ? `/api/customers/${editingId}` : "/api/customers";
      const method = editingId ? "PUT" : "POST";

      await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      setShowForm(false);
      setEditingId(null);
      setForm({ name: "", contact_person: "", email: "", address: "", customer_type: "corporate", representative: "" });
      fetchCustomers();
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (c: Customer) => {
    setForm({
      name: c.name,
      contact_person: c.contact_person || "",
      email: c.email || "",
      address: c.address || "",
      customer_type: c.customer_type || "corporate",
      representative: c.representative || "",
    });
    setEditingId(c.id);
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("この顧客を削除しますか？")) return;
    const res = await fetch(`/api/customers/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json();
      alert(data.error || "削除に失敗しました");
      return;
    }
    fetchCustomers();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4 md:mb-6">
        <h1 className="text-xl md:text-2xl font-bold tracking-tight">顧客管理</h1>
        <button
          onClick={() => {
            setShowForm(true);
            setEditingId(null);
            setForm({ name: "", contact_person: "", email: "", address: "", customer_type: "corporate", representative: "" });
          }}
          className="bg-slate-900 text-white px-3 py-2 text-sm md:px-4 md:text-base rounded-lg hover:bg-slate-800"
        >
          + 顧客追加
        </button>
      </div>

      {/* Search */}
      <div className="mb-4">
        <input
          type="text"
          placeholder="顧客名・メールで検索..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full md:max-w-md px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Form modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-end md:items-center justify-center z-50">
          <div className="bg-white rounded-t-2xl md:rounded-xl p-6 w-full md:max-w-lg max-h-[85vh] overflow-auto">
            <h2 className="text-lg font-bold mb-4">
              {editingId ? "顧客編集" : "顧客追加"}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">顧客企業名 *</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="株式会社サンプル"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">代表者役職と氏名</label>
                <input
                  value={form.representative}
                  onChange={(e) => setForm({ ...form, representative: e.target.value })}
                  placeholder="代表取締役 山田太郎"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">担当者名</label>
                <input
                  value={form.contact_person}
                  onChange={(e) => setForm({ ...form, contact_person: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">メールアドレス</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">住所</label>
                <textarea
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  rows={2}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">区分</label>
                <select
                  value={form.customer_type}
                  onChange={(e) => setForm({ ...form, customer_type: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                >
                  <option value="corporate">法人</option>
                  <option value="individual">個人</option>
                </select>
              </div>
              <div className="flex gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  キャンセル
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-50"
                >
                  {saving ? "保存中..." : editingId ? "更新" : "作成"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Mobile: Card layout */}
      <div className="md:hidden space-y-3">
        {customers.length === 0 ? (
          <p className="text-center text-slate-400 py-8">顧客がまだ登録されていません</p>
        ) : (
          customers.map((c) => (
            <div key={c.id} className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
              <div className="flex items-start justify-between">
                <Link href={`/customers/${c.id}`} className="hover:text-slate-600">
                  <p className="font-medium">{c.name}</p>
                  {c.contact_person && (
                    <p className="text-sm text-slate-500 mt-0.5">{c.contact_person}</p>
                  )}
                </Link>
                <span className={`px-2 py-0.5 rounded text-xs shrink-0 ${c.customer_type === "corporate" ? "bg-slate-100 text-slate-700 border border-slate-200" : "bg-indigo-50 text-indigo-700 border border-indigo-200"}`}>
                  {c.customer_type === "corporate" ? "法人" : "個人"}
                </span>
              </div>
              {c.email && <p className="text-sm text-slate-500 mt-2 truncate">{c.email}</p>}
              <div className="flex gap-4 mt-3 pt-3 border-t border-slate-100">
                <button onClick={() => startEdit(c)} className="text-slate-700 hover:text-slate-900 text-sm font-medium">
                  編集
                </button>
                <button onClick={() => handleDelete(c.id)} className="text-red-600 text-sm font-medium">
                  削除
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop: Table */}
      <div className="hidden md:block bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="w-full">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="text-left px-4 py-3 text-sm font-medium text-slate-600">顧客名</th>
              <th className="text-left px-4 py-3 text-sm font-medium text-slate-600">担当者</th>
              <th className="text-left px-4 py-3 text-sm font-medium text-slate-600">メール</th>
              <th className="text-left px-4 py-3 text-sm font-medium text-slate-600">区分</th>
              <th className="text-right px-4 py-3 text-sm font-medium text-slate-600">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {customers.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                  顧客がまだ登録されていません
                </td>
              </tr>
            ) : (
              customers.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium">
                    <Link href={`/customers/${c.id}`} className="text-slate-900 hover:text-slate-600">
                      {c.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{c.contact_person}</td>
                  <td className="px-4 py-3 text-slate-600">{c.email}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded text-xs ${c.customer_type === "corporate" ? "bg-slate-100 text-slate-700 border border-slate-200" : "bg-indigo-50 text-indigo-700 border border-indigo-200"}`}>
                      {c.customer_type === "corporate" ? "法人" : "個人"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => startEdit(c)}
                      className="text-slate-700 hover:text-slate-900 text-sm mr-3"
                    >
                      編集
                    </button>
                    <button
                      onClick={() => handleDelete(c.id)}
                      className="text-red-600 hover:text-red-800 text-sm"
                    >
                      削除
                    </button>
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
