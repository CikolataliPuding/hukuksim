import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // Vaka dosyaları çalışma anında fs ile okunuyor (API rotaları, getCase). Yol dinamik olduğu
  // için Next.js bunları sunucu paketine kendiliğinden eklemeyebilir; Vercel'de eksik kalmasın.
  outputFileTracingIncludes: {
    "/**": ["./data/cases/**/*"],
  },
  partialPrefetching: true,
  // Service worker her zaman en güncel hâliyle alınsın (Next.js PWA rehberi)
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
