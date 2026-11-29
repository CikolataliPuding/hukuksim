import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Inter, Source_Serif_4 } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import { TermProvider } from "@/components/Terms";

// İkisi de latin-ext: ğ, ş, ı, İ gibi Türkçe karakterler için gerekli.
const inter = Inter({ subsets: ["latin", "latin-ext"], variable: "--font-inter" });
const serif = Source_Serif_4({ subsets: ["latin", "latin-ext"], variable: "--font-source-serif" });

export const metadata: Metadata = {
  title: "HukukSim — TCK Simülasyonu",
  description: "Hukuk öğrencileri için ceza hukuku dava simülasyonu",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className={`h-full antialiased ${inter.variable} ${serif.variable}`}>
      <body className="flex min-h-full flex-col">
        <header className="border-b border-line bg-surface">
          <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-1 px-4 py-3">
            <Link href="/" className="font-serif text-lg font-semibold text-foreground">
              <span className="text-accent">⚖</span> HukukSim
            </Link>
            <Link href="/" className="text-sm text-muted hover:text-foreground">
              Dosya dolabı
            </Link>
            <Link href="/kanun" className="text-sm text-muted hover:text-foreground">
              Madde rehberi
            </Link>
          </nav>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-8">
          <TermProvider>{children}</TermProvider>
        </main>
        <footer className="border-t border-line bg-surface">
          <p className="mx-auto max-w-6xl px-4 py-3 text-xs leading-relaxed text-subtle">
            HukukSim eğitim amaçlı bir yazılım projesidir. Vakalar kurgusaldır ve yapay zekâ desteğiyle
            hazırlanmıştır; hukuki içerik hukukçu onayı beklemektedir ve hata içerebilir. Hukuki danışmanlık
            yerine geçmez.
          </p>
        </footer>
        <Analytics />
      </body>
    </html>
  );
}
