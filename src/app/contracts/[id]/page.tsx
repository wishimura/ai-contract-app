"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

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

const statusFlow = ["draft", "ready", "sent", "signed"];

export default function ContractDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [contract, setContract] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState({
    title: "",
    amount: "",
    start_date: "",
    end_date: "",
    payment_terms: "",
    notes: "",
  });
  const [saving, setSaving] = useState(false);

  const fetchContract = () => {
    fetch(`/api/contracts/${id}`)
      .then((r) => r.json())
      .then((data) => {
        setContract(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    fetchContract();
  }, [id]);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const res = await fetch(`/api/contracts/${id}/generate`, { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        setContract((prev: any) => ({ ...prev, generated_html: data.html }));
        setShowPreview(true);
        fetchContract();
      } else {
        alert(data.error);
      }
    } finally {
      setGenerating(false);
    }
  };

  const handleReview = async () => {
    setReviewing(true);
    try {
      const res = await fetch(`/api/contracts/${id}/review`, { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        setContract((prev: any) => ({ ...prev, ai_review: data.review }));
        fetchContract();
      } else {
        alert(data.error);
      }
    } finally {
      setReviewing(false);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    const res = await fetch(`/api/contracts/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    if (!res.ok) {
      alert("ステータスの変更に失敗しました");
    }
    fetchContract();
  };

  const handleDownloadPdf = () => {
    window.open(`/api/contracts/${id}/pdf`, "_blank");
  };

  const handleDownloadWord = () => {
    window.open(`/api/contracts/${id}/word`, "_blank");
  };

  const handleDuplicate = async () => {
    const res = await fetch(`/api/contracts/${id}/duplicate`, { method: "POST" });
    if (res.ok) {
      const copy = await res.json();
      router.push(`/contracts/${copy.id}`);
    } else {
      alert("複製に失敗しました");
    }
  };

  const handleDelete = async () => {
    if (!confirm("この契約を削除しますか？（この操作は元に戻せません）")) return;
    const res = await fetch(`/api/contracts/${id}`, { method: "DELETE" });
    if (res.ok) {
      router.push("/contracts");
    } else {
      const data = await res.json();
      alert(data.error || "削除に失敗しました");
    }
  };

  const openEdit = () => {
    setEditForm({
      title: contract.title || "",
      amount: contract.amount ? String(contract.amount) : "",
      start_date: contract.start_date ? contract.start_date.split("T")[0] : "",
      end_date: contract.end_date ? contract.end_date.split("T")[0] : "",
      payment_terms: contract.payment_terms || "",
      notes: contract.notes || "",
    });
    setShowEdit(true);
  };

  const handleEditSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/contracts/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...editForm,
          amount: editForm.amount ? Number(editForm.amount) : null,
        }),
      });
      if (res.ok) {
        setShowEdit(false);
        fetchContract();
      } else {
        alert("更新に失敗しました");
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64">読み込み中...</div>;
  }

  if (!contract) {
    return (
      <div className="text-center py-12">
        <p className="text-red-600 mb-4">契約が見つかりません</p>
        <Link href="/contracts" className="text-slate-500 hover:text-slate-900">← 契約一覧に戻る</Link>
      </div>
    );
  }

  const currentStatusIndex = statusFlow.indexOf(contract.status);
  const nextStatus = statusFlow[currentStatusIndex + 1];

  const formatAmount = (amount: number | null) => {
    if (!amount) return "-";
    return `¥${Number(amount).toLocaleString()}`;
  };

  return (
    <div>
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-4 md:mb-6">
        <div className="min-w-0">
          <Link href="/contracts" className="text-sm text-slate-500 hover:text-slate-900 mb-1 inline-block">
            ← 契約一覧に戻る
          </Link>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight truncate">{contract.title}</h1>
          <p className="text-slate-500 text-sm md:text-base">{contract.customer_name}</p>
        </div>
        <span className={`px-3 py-1.5 md:px-4 md:py-2 rounded-full text-xs md:text-sm font-medium shrink-0 ${statusColors[contract.status] || ""}`}>
          {statusLabels[contract.status] || contract.status}
        </span>
      </div>

      {/* Action buttons */}
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 sm:gap-3 mb-4 md:mb-6">
        <button
          onClick={handleGenerate}
          disabled={generating}
          className="px-3 py-2 text-sm md:px-4 md:text-base bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-50"
        >
          {generating ? "生成中..." : "契約書を生成"}
        </button>

        {contract.generated_html && (
          <>
            <button
              onClick={() => setShowPreview(true)}
              className="px-3 py-2 text-sm md:px-4 md:text-base border border-slate-300 bg-white rounded-lg hover:bg-slate-50"
            >
              プレビュー
            </button>
            <button
              onClick={handleReview}
              disabled={reviewing}
              className="px-3 py-2 text-sm md:px-4 md:text-base border border-slate-300 bg-white rounded-lg hover:bg-slate-50 disabled:opacity-50"
            >
              {reviewing ? "レビュー中..." : "AIレビュー"}
            </button>
            <button
              onClick={handleDownloadPdf}
              className="px-3 py-2 text-sm md:px-4 md:text-base border border-slate-300 bg-white rounded-lg hover:bg-slate-50"
            >
              PDF出力
            </button>
            <button
              onClick={handleDownloadWord}
              className="px-3 py-2 text-sm md:px-4 md:text-base border border-slate-300 bg-white rounded-lg hover:bg-slate-50"
            >
              Word出力
            </button>
          </>
        )}

        <button
          onClick={openEdit}
          className="px-3 py-2 text-sm md:px-4 md:text-base border border-slate-300 bg-white rounded-lg hover:bg-slate-50"
        >
          編集
        </button>

        <button
          onClick={handleDuplicate}
          className="px-3 py-2 text-sm md:px-4 md:text-base border border-slate-300 bg-white rounded-lg hover:bg-slate-50"
        >
          複製
        </button>

        {contract.status !== "signed" && (
          <button
            onClick={handleDelete}
            className="px-3 py-2 text-sm md:px-4 md:text-base border border-red-200 text-red-600 bg-white rounded-lg hover:bg-red-50"
          >
            削除
          </button>
        )}

        {nextStatus && (
          <button
            onClick={() => handleStatusChange(nextStatus)}
            className="col-span-2 sm:col-span-1 px-3 py-2 text-sm md:px-4 md:text-base bg-slate-700 text-white rounded-lg hover:bg-slate-600"
          >
            → {statusLabels[nextStatus]}に変更
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Contract info */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 md:p-6">
            <h2 className="text-lg font-semibold mb-4">契約情報</h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
              <div>
                <dt className="text-sm text-slate-500">契約種別</dt>
                <dd className="font-medium">{contract.type === "basic" ? "基本契約" : "個別契約"}</dd>
              </div>
              <div>
                <dt className="text-sm text-slate-500">金額</dt>
                <dd className="font-medium font-mono">{formatAmount(contract.amount)}</dd>
              </div>
              <div>
                <dt className="text-sm text-slate-500">開始日</dt>
                <dd className="font-medium">
                  {contract.start_date ? new Date(contract.start_date).toLocaleDateString("ja-JP") : "-"}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-slate-500">終了日</dt>
                <dd className="font-medium">
                  {contract.end_date ? new Date(contract.end_date).toLocaleDateString("ja-JP") : "-"}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-sm text-slate-500">支払条件</dt>
                <dd className="font-medium">{contract.payment_terms || "-"}</dd>
              </div>
              {contract.notes && (
                <div className="col-span-2">
                  <dt className="text-sm text-slate-500">備考</dt>
                  <dd className="font-medium whitespace-pre-wrap">{contract.notes}</dd>
                </div>
              )}
            </dl>
          </div>

          {/* AI Review */}
          {contract.ai_review && (
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <h2 className="text-lg font-semibold mb-4">AIレビュー結果</h2>
              <div
                className="prose prose-sm max-w-none"
                dangerouslySetInnerHTML={{
                  __html: contract.ai_review
                    .replace(/^### (.+)$/gm, '<h3 class="text-base font-semibold mt-4 mb-2">$1</h3>')
                    .replace(/^## (.+)$/gm, '<h2 class="text-lg font-semibold mt-5 mb-2">$1</h2>')
                    .replace(/^# (.+)$/gm, '<h1 class="text-xl font-bold mt-6 mb-3">$1</h1>')
                    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
                    .replace(/^- (.+)$/gm, '<li class="ml-4">$1</li>')
                    .replace(/\n/g, "<br>"),
                }}
              />
            </div>
          )}
        </div>

        {/* History sidebar */}
        <div>
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <h2 className="text-lg font-semibold mb-4">履歴</h2>
            <div className="space-y-3">
              {contract.history && contract.history.length > 0 ? (
                contract.history.map((h: any) => (
                  <div key={h.id} className="border-l-2 border-slate-200 pl-3">
                    <p className="text-sm">{h.details}</p>
                    <p className="text-xs text-slate-400">
                      {new Date(h.created_at).toLocaleString("ja-JP")}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-400">履歴がありません</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Edit modal */}
      {showEdit && (
        <div className="fixed inset-0 bg-black/50 flex items-end md:items-center justify-center z-50 md:p-4">
          <div className="bg-white rounded-t-2xl md:rounded-xl p-4 md:p-6 w-full md:max-w-lg max-h-[85vh] overflow-auto">
            <h2 className="text-lg font-bold mb-4">契約情報を編集</h2>
            <form onSubmit={handleEditSave} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">案件名</label>
                <input
                  value={editForm.title}
                  onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">金額（円）</label>
                <input
                  type="number"
                  min="0"
                  value={editForm.amount}
                  onChange={(e) => setEditForm({ ...editForm, amount: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">開始日</label>
                  <input
                    type="date"
                    value={editForm.start_date}
                    onChange={(e) => setEditForm({ ...editForm, start_date: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">終了日</label>
                  <input
                    type="date"
                    value={editForm.end_date}
                    onChange={(e) => setEditForm({ ...editForm, end_date: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">支払条件</label>
                <input
                  value={editForm.payment_terms}
                  onChange={(e) => setEditForm({ ...editForm, payment_terms: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">備考</label>
                <textarea
                  value={editForm.notes}
                  onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="flex gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => setShowEdit(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  キャンセル
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-50"
                >
                  {saving ? "保存中..." : "保存"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Preview modal */}
      {showPreview && contract.generated_html && (
        <div className="fixed inset-0 bg-black/50 flex items-end md:items-center justify-center z-50 md:p-4">
          <div className="bg-white rounded-t-2xl md:rounded-xl w-full md:max-w-4xl h-[95vh] md:max-h-[90vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-3 md:p-4 border-b shrink-0">
              <h2 className="text-base md:text-lg font-semibold">契約書プレビュー</h2>
              <div className="flex gap-2">
                <button
                  onClick={handleDownloadPdf}
                  className="px-3 py-1.5 bg-slate-900 text-white rounded-lg text-sm hover:bg-slate-800"
                >
                  PDF
                </button>
                <button
                  onClick={() => setShowPreview(false)}
                  className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm hover:bg-slate-50"
                >
                  閉じる
                </button>
              </div>
            </div>
            <div
              className="rendered-html flex-1 overflow-auto p-4 md:p-8"
              dangerouslySetInnerHTML={{ __html: contract.generated_html }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
