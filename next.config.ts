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
