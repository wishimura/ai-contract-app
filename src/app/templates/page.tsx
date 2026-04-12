"use client";

import { useEffect, useRef, useState } from "react";

const AVAILABLE_VARIABLES = [
  { key: "customer_name", label: "顧客企業名" },
  { key: "customer_representative", label: "代表者役職と氏名" },
  { key: "customer_address", label: "顧客住所" },
  { key: "company_name", label: "自社名" },
  { key: "title", label: "案件名" },
  { key: "amount", label: "金額" },
  { key: "start_date", label: "開始日" },
  { key: "end_date", label: "終了日" },
  { key: "payment_terms", label: "支払条件" },
  { key: "contract_date", label: "契約日" },
  { key: "notes", label: "特記事項" },
];

interface Template {
  id: number;
  name: string;
  type: string;
  content: string;
  version: number;
  is_active: boolean;
  created_at: string;
}

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({ name: "", content: "" });
  const [showNew, setShowNew] = useState(false);
  const [newForm, setNewForm] = useState({ name: "", type: "basic", content: "" });
  const [importing, setImporting] = useState(false);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const editTextareaRef = useRef<HTMLTextAreaElement>(null);
  const newTextareaRef = useRef<HTMLTextAreaElement>(null);

  const insertVariable = (
    target: "edit" | "new",
    variableKey: string
  ) => {
    const tag = `{{${variableKey}}}`;
    const textarea = target === "edit" ? editTextareaRef.current : newTextareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const current = target === "edit" ? editForm.content : newForm.content;
    const newContent = current.slice(0, start) + tag + current.slice(end);

    if (target === "edit") {
      setEditForm({ ...editForm, content: newContent });
    } else {
      setNewForm({ ...newForm, content: newContent });
    }

    // Restore focus and cursor position after React re-renders
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + tag.length, start + tag.length);
    }, 0);
  };

  const sampleVariables: Record<string, string> = {
    "{{customer_name}}": "株式会社サンプル",
    "{{customer_representative}}": "代表取締役 山田太郎",
    "{{company_name}}": "当社",
    "{{title}}": "Webシステム開発業務委託",
    "{{amount}}": "1,000,000",
    "{{start_date}}": "2025年4月1日",
    "{{end_date}}": "2026年3月31日",
    "{{payment_terms}}": "月末締め翌月末払い",
    "{{contract_date}}": "2025年4月1日",
    "{{notes}}": "<h2>特記事項</h2><p>サンプル備考テキスト</p>",
    "{{customer_address}}": "東京都渋谷区1-2-3",
  };

  const applyPreview = (html: string) => {
    let result = html;
    for (const [key, value] of Object.entries(sampleVariables)) {
      result = result.replace(new RegExp(key.replace(/[{}]/g, "\\$&"), "g"), value);
    }
    return result;
  };

  const fetchTemplates = () => {
    fetch("/api/templates")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setTemplates(data);
      })
      .catch(() => {});
  };

  useEffect(() => {
    fetchTemplates();
  }, []);

  const handleSave = async () => {
    if (!selectedTemplate) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/templates/${selectedTemplate.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });
      if (res.ok) {
        const updated = await res.json();
        setSelectedTemplate(updated);
      }
      setEditing(false);
      fetchTemplates();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("このテンプレートを削除しますか？")) return;
    const res = await fetch(`/api/templates/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json();
      alert(data.error || "削除に失敗しました");
      return;
    }
    if (selectedTemplate?.id === id) {
      setSelectedTemplate(null);
      setEditing(false);
    }
    fetchTemplates();
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch("/api/templates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newForm),
    });
    setShowNew(false);
    setNewForm({ name: "", type: "basic", content: "" });
    setImportMessage(null);
    fetchTemplates();
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    setImportMessage(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/templates/import", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        setImportMessage(`エラー: ${data.error}`);
        return;
      }

      // Populate form with imported content
      setNewForm((prev) => ({
        ...prev,
        name: prev.name || file.name.replace(/\.(docx|pdf|html|htm|txt)$/i, ""),
        content: data.html,
      }));

      setImportMessage(
        `「${data.fileName}」を読み込みました。必要に応じて編集し、{{変数}}を追加してください。`
      );
    } catch (error) {
      setImportMessage("ファイルの読み込みに失敗しました");
    } finally {
      setImporting(false);
      // Reset file input so same file can be re-uploaded
      e.target.value = "";
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4 md:mb-6">
        <h1 className="text-xl md:text-2xl font-bold">テンプレート管理</h1>
        <button
          onClick={() => setShowNew(true)}
          className="bg-blue-600 text-white px-3 py-2 text-sm md:px-4 md:text-base rounded-lg hover:bg-blue-700"
        >
          + 新規テンプレ
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* List */}
        <div className="space-y-3">
          {templates.map((t) => (
            <div
              key={t.id}
              className={`p-4 rounded-xl border transition-colors ${
                selectedTemplate?.id === t.id
                  ? "border-blue-500 bg-blue-50"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <button
                onClick={() => {
                  setSelectedTemplate(t);
                  setEditForm({ name: t.name, content: t.content });
                  setEditing(false);
                }}
                className="w-full text-left"
              >
                <p className="font-medium">{t.name}</p>
                <div className="flex gap-2 mt-1">
                  <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                    {t.type === "basic" ? "基本契約" : "個別契約"}
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                    v{t.version}
                  </span>
                </div>
              </button>
              <div className="flex gap-3 mt-2 pt-2 border-t border-slate-100">
                <button
                  onClick={() => {
                    setSelectedTemplate(t);
                    setEditForm({ name: t.name, content: t.content });
                    setEditing(true);
                  }}
                  className="text-blue-600 text-sm font-medium"
                >
                  編集
                </button>
                <button
                  onClick={() => handleDelete(t.id)}
                  className="text-red-600 text-sm font-medium"
                >
                  削除
                </button>
              </div>
            </div>
          ))}
          {templates.length === 0 && (
            <p className="text-slate-400 text-center py-8">テンプレートがありません</p>
          )}
        </div>

        {/* Detail / Editor */}
        <div className="lg:col-span-2">
          {selectedTemplate ? (
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 md:p-6">
              <div className="flex items-start sm:items-center justify-between gap-2 mb-4">
                <div>
                  {editing ? (
                    <input
                      value={editForm.name}
                      onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                      className="text-lg font-semibold px-2 py-1 border border-slate-300 rounded"
                    />
                  ) : (
                    <h2 className="text-lg font-semibold">{selectedTemplate.name}</h2>
                  )}
                  <p className="text-sm text-slate-500">
                    バージョン: {selectedTemplate.version} | 種別:{" "}
                    {selectedTemplate.type === "basic" ? "基本契約" : "個別契約"}
                  </p>
                </div>
                <div className="flex gap-2">
                  {editing ? (
                    <>
                      <button
                        onClick={handleSave}
                        disabled={saving}
                        className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50"
                      >
                        {saving ? "保存中..." : "保存"}
                      </button>
                      <button
                        onClick={() => setEditing(false)}
                        className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm hover:bg-slate-50"
                      >
                        キャンセル
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => setEditing(true)}
                      className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm hover:bg-slate-50"
                    >
                      編集
                    </button>
                  )}
                </div>
              </div>

              {editing ? (
                <>
                  <div className="mb-2">
                    <p className="text-xs text-slate-500 mb-1">
                      変数を挿入（カーソル位置に）:
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {AVAILABLE_VARIABLES.map((v) => (
                        <button
                          key={v.key}
                          type="button"
                          onClick={() => insertVariable("edit", v.key)}
                          className="px-2 py-0.5 text-xs bg-slate-100 hover:bg-blue-100 border border-slate-200 rounded"
                          title={`{{${v.key}}}`}
                        >
                          + {v.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea
                    ref={editTextareaRef}
                    value={editForm.content}
                    onChange={(e) => setEditForm({ ...editForm, content: e.target.value })}
                    rows={20}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono text-sm"
                  />
                </>
              ) : (
                <>
                  <div className="flex gap-2 mb-3">
                    <button
                      onClick={() => setPreviewMode(false)}
                      className={`px-3 py-1 text-xs rounded-lg ${!previewMode ? "bg-blue-600 text-white" : "border border-slate-300 hover:bg-slate-50"}`}
                    >
                      テンプレート
                    </button>
                    <button
                      onClick={() => setPreviewMode(true)}
                      className={`px-3 py-1 text-xs rounded-lg ${previewMode ? "bg-blue-600 text-white" : "border border-slate-300 hover:bg-slate-50"}`}
                    >
                      変数プレビュー
                    </button>
                  </div>
                  {previewMode && (
                    <p className="text-xs text-slate-400 mb-2">
                      {"{{変数}}"} にサンプル値を差し込んで表示しています
                    </p>
                  )}
                  <div className="border border-slate-200 rounded-lg p-4 max-h-[600px] overflow-auto">
                    <div
                      dangerouslySetInnerHTML={{
                        __html: previewMode
                          ? applyPreview(selectedTemplate.content)
                          : selectedTemplate.content,
                      }}
                    />
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center text-slate-400">
              テンプレートを選択してください
            </div>
          )}
        </div>
      </div>

      {/* New template modal */}
      {showNew && (
        <div className="fixed inset-0 bg-black/50 flex items-end md:items-center justify-center z-50 md:p-4">
          <div className="bg-white rounded-t-2xl md:rounded-xl p-4 md:p-6 w-full md:max-w-2xl max-h-[90vh] overflow-auto">
            <h2 className="text-lg font-bold mb-4">新規テンプレート作成</h2>

            {/* File import */}
            <div className="mb-4 p-4 border border-dashed border-slate-300 rounded-lg bg-slate-50">
              <p className="text-sm font-medium mb-2">
                📄 既存のファイルから取り込む（任意）
              </p>
              <p className="text-xs text-slate-500 mb-3">
                Word (.docx) / PDF / HTML / テキスト ファイルを取り込んでテンプレートのベースにできます
              </p>
              <label
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg cursor-pointer text-sm font-medium ${
                  importing
                    ? "bg-slate-300 text-slate-500 cursor-not-allowed"
                    : "bg-white border border-slate-300 hover:bg-slate-100"
                }`}
              >
                {importing ? "読み込み中..." : "ファイルを選択"}
                <input
                  type="file"
                  accept=".docx,.pdf,.html,.htm,.txt"
                  onChange={handleFileImport}
                  disabled={importing}
                  className="hidden"
                />
              </label>
              {importMessage && (
                <p
                  className={`mt-2 text-xs ${
                    importMessage.startsWith("エラー") ? "text-red-600" : "text-green-700"
                  }`}
                >
                  {importMessage}
                </p>
              )}
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">テンプレート名 *</label>
                <input
                  required
                  value={newForm.name}
                  onChange={(e) => setNewForm({ ...newForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">種別 *</label>
                <select
                  value={newForm.type}
                  onChange={(e) => setNewForm({ ...newForm, type: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                >
                  <option value="basic">基本契約</option>
                  <option value="individual">個別契約</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  テンプレートHTML *
                </label>
                <p className="text-xs text-slate-500 mb-1">
                  変数を挿入（カーソル位置に）:
                </p>
                <div className="flex flex-wrap gap-1 mb-2">
                  {AVAILABLE_VARIABLES.map((v) => (
                    <button
                      key={v.key}
                      type="button"
                      onClick={() => insertVariable("new", v.key)}
                      className="px-2 py-0.5 text-xs bg-slate-100 hover:bg-blue-100 border border-slate-200 rounded"
                      title={`{{${v.key}}}`}
                    >
                      + {v.label}
                    </button>
                  ))}
                </div>
                <textarea
                  ref={newTextareaRef}
                  required
                  value={newForm.content}
                  onChange={(e) => setNewForm({ ...newForm, content: e.target.value })}
                  rows={15}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono text-sm"
                />
              </div>
              <div className="flex gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setShowNew(false);
                    setImportMessage(null);
                  }}
                  className="px-4 py-2 border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  キャンセル
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  作成
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
