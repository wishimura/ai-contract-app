import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Exclude native / large packages from being bundled by Next.js so they work
  // correctly in serverless functions on Vercel.
  serverExternalPackages: [
    "@sparticuz/chromium",
    "puppeteer-core",
    "mammoth",
    "pdf-parse",
  ],
};

export default nextConfig;
