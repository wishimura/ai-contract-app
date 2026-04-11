import type { Metadata, Viewport } from "next";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import { DbInitializer } from "@/components/DbInitializer";

export const metadata: Metadata = {
  title: "契約管理システム",
  description: "契約書生成・管理アプリケーション",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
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
          {/* pb-20 on mobile for bottom nav clearance, md:ml-64 for desktop sidebar */}
          <main className="flex-1 p-4 pb-20 md:p-6 md:pb-6 md:ml-64">{children}</main>
        </div>
      </body>
    </html>
  );
}
