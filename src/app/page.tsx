import { loadAllCases } from "@/lib/cases/repository";
import { estimateMinutes } from "@/lib/progress";
import CaseCabinet, { type CabinetCase } from "@/components/CaseCabinet";

export default function Home() {
  const cases: CabinetCase[] = loadAllCases().map((c) => ({
    id: c.id,
    title: c.title,
    level: c.level,
    tags: c.tags,
    verified: c.verified,
    minutes: estimateMinutes([c.trials?.savci, c.trials?.mudafi]),
    whatIf: c.variations.filter((v) => v.question).length,
  }));
  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-3xl font-semibold sm:text-4xl">Dosya dolabı</h1>
        <p className="mt-2 max-w-2xl text-muted">
          Bir dosya seçin, delilleri inceleyin, notlarınızı alın; sonra savcı ya da müdafi olarak
          duruşma salonuna çıkın.
        </p>
      </section>
      <aside
        role="note"
        aria-label="Önemli uyarı"
        className="rounded-xl border border-warn/40 border-l-4 border-l-warn bg-warn-bg px-4 py-3 text-sm text-warn"
      >
        <p className="font-semibold">⚠ Bu bir eğitim amaçlı yazılım projesidir.</p>
        <ul className="mt-1 list-disc space-y-0.5 pl-5">
          <li>
            Vakalar gerçek Yargıtay kararlarından esinlenmiş <strong>kurgusal</strong> olaylardır; senaryolar
            yapay zekâ desteğiyle hazırlanmıştır.
          </li>
          <li>
            Hukuki içerik henüz bir hukukçu tarafından onaylanmamıştır; madde, oran ve ceza bilgileri{" "}
            <strong>hata içerebilir</strong>.
          </li>
          <li>Hukuki danışmanlık yerine geçmez. Gerçek bir hukuki sorununuz için bir avukata başvurun.</li>
        </ul>
      </aside>
      <CaseCabinet cases={cases} />
    </div>
  );
}
