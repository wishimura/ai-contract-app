"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/", label: "ダッシュボード", shortLabel: "ホーム", icon: "📊" },
  { href: "/customers", label: "顧客管理", shortLabel: "顧客", icon: "👥" },
  { href: "/contracts", label: "契約一覧", shortLabel: "契約", icon: "📋" },
  { href: "/contracts/new", label: "契約作成", shortLabel: "作成", icon: "✏️" },
  { href: "/templates", label: "テンプレート", shortLabel: "テンプレ", icon: "📄" },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="fixed left-0 top-0 h-full w-64 bg-slate-900 text-white p-4 flex-col hidden md:flex">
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

      {/* Mobile bottom navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 z-50 md:hidden safe-bottom">
        <ul className="flex justify-around items-center h-16">
          {navItems.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <li key={item.href} className="flex-1">
                <Link
                  href={item.href}
                  className={`flex flex-col items-center justify-center gap-0.5 py-2 transition-colors ${
                    isActive
                      ? "text-blue-600"
                      : "text-slate-400"
                  }`}
                >
                  <span className="text-xl leading-none">{item.icon}</span>
                  <span className="text-[10px] font-medium leading-tight">{item.shortLabel}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
