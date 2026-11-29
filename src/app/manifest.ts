import type { MetadataRoute } from "next";

/** Uygulama gibi kurulum (PWA): telefonda "Ana ekrana ekle". */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "HukukSim — Ceza Hukuku Dava Simülasyonu",
    short_name: "HukukSim",
    description: "Hukuk öğrencileri için ceza hukuku dava simülasyonu: dosyayı incele, cezayı hesapla, duruşmaya çık.",
    lang: "tr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f4efe3",
    theme_color: "#1f2a44",
    categories: ["education"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
