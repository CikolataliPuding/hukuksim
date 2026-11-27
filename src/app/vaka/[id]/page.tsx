import Link from "next/link";
import { notFound } from "next/navigation";
import { getCase, loadAllCases, toPublicCase } from "@/lib/cases/repository";

export function generateStaticParams() {
  return loadAllCases().map((c) => ({ id: c.id }));
}

export default async function CasePage({ params }: PageProps<"/vaka/[id]">) {
  const { id } = await params;
  const full = getCase(id);
  if (!full) notFound();
  const c = toPublicCase(full);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">{c.title}</h1>
        {!c.verified && (
          <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
            Bu vaka taslaktır; hukuki içerik henüz bir hukukçu tarafından onaylanmadı.
          </p>
        )}
      </div>

      <section className="rounded-xl border border-stone-200 bg-white p-5">
        <h2 className="font-semibold">Olay</h2>
        <p className="mt-2 leading-relaxed text-stone-700">{c.narrative}</p>
      </section>

      <section>
        <h2 className="font-semibold">Delil dosyası</h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {c.evidence.map((e) => (
            <li key={e.id} className="rounded-xl border border-stone-200 bg-white p-4">
              <p className="text-xs uppercase text-stone-500">
                {e.id} · {e.type}
              </p>
              <p className="font-medium">{e.title}</p>
              <p className="mt-1 text-sm text-stone-600">{e.content}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-wrap gap-3">
        <Link
          href={`/hesaplama/${c.id}`}
          className="rounded-lg border border-stone-300 bg-white px-4 py-2 hover:bg-stone-50"
        >
          🧮 Ceza hesaplama atölyesi
        </Link>
        <Link
          href={`/durusma/${c.id}/savci`}
          className="rounded-lg bg-stone-900 px-4 py-2 text-white hover:bg-stone-700"
        >
          ⚖️ Duruşma — Savcı ol
        </Link>
        <Link
          href={`/durusma/${c.id}/mudafi`}
          className="rounded-lg bg-stone-900 px-4 py-2 text-white hover:bg-stone-700"
        >
          🛡️ Duruşma — Müdafi ol
        </Link>
      </section>
    </div>
  );
}
