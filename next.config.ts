import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Exclude native / large packages from being bundled by Next.js so they work
  // correctly in serverless functions on Vercel.
  serverExternalPackages: [
    "@sparticuz/chromium",
    "puppeteer-core",
    "mammoth",
    "html-to-docx",
  ],
  // Ensure the chromium binary files (brotli-compressed) are included in the
  // serverless function bundle on Vercel. Without this, @sparticuz/chromium
  // can't find its bin directory at runtime.
  outputFileTracingIncludes: {
    "/api/contracts/**": [
      "./node_modules/@sparticuz/chromium/bin/**",
    ],
  },
};

export default nextConfig;
