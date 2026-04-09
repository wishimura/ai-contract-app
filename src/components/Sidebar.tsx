"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/", label: "ダッシュボード", icon: "📊" },
  { href: "/customers", label: "顧客管理", icon: "👥" },
  { href: "/contracts", label: "契約一覧", icon: "📋" },
  { href: "/contracts/new", label: "契約作成", icon: "✏️" },
  { href: "/templates", label: "テンプレート", icon: "📄" },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 h-full w-64 bg-slate-900 text-white p-4 flex flex-col">
      <div className="mb-8">
        <h1 className="text-xl font-bold">契約管理システム</h1>
        <p className="text-slate-400 text-sm mt-1">Contract Manager</p>
      </div>
      <nav className="flex-1">
        <ul className="space-y-1">
          {navItems.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors ${
                    isActive
                      ? "bg-blue-600 text-white"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <span>{item.icon}</span>
                  <span>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="text-slate-500 text-xs pt-4 border-t border-slate-700">
        v1.0.0 MVP
      </div>
    </aside>
  );
}
