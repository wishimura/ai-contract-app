import type { Metadata } from "next";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import { DbInitializer } from "@/components/DbInitializer";

export const metadata: Metadata = {
  title: "契約管理システム",
  description: "契約書生成・管理アプリケーション",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <DbInitializer />
        <div className="flex min-h-screen">
          <Sidebar />
          <main className="flex-1 p-6 ml-64">{children}</main>
        </div>
      </body>
    </html>
  );
}
