import Link from "next/link";
import { loadAllCases } from "@/lib/cases/repository";

const LEVELS = { 1: "Başlangıç", 2: "Orta", 3: "İleri" } as const;

export default function Home() {
  const cases = loadAllCases();
  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-3xl font-bold">TCK Dava Simülasyonu</h1>
        <p className="mt-2 max-w-2xl text-stone-600">
          Bir vaka seçin, dosyayı inceleyin, cezayı hesaplayın ve yapay zekâya karşı savcı ya da
          müdafi olarak duruşmaya çıkın.
        </p>
      </section>
      <ul className="grid gap-4 sm:grid-cols-2">
        {cases.map((c) => (
          <li key={c.id} className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">{c.title}</h2>
              <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs text-stone-600">
                Seviye {c.level} · {LEVELS[c.level]}
              </span>
            </div>
            <p className="mt-2 text-sm text-stone-600">{c.tags.join(" · ")}</p>
            {!c.verified && (
              <p className="mt-2 text-xs text-amber-700">Taslak — hukukçu onayı bekliyor</p>
            )}
            <Link
              href={`/vaka/${c.id}`}
              className="mt-4 inline-block rounded-lg bg-stone-900 px-4 py-2 text-sm text-white hover:bg-stone-700"
            >
              Dosyayı aç
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
