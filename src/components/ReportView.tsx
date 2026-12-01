"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { Trial, Variation } from "@/lib/cases/schema";
import { ROLE_LABELS } from "@/lib/trial/phases";
import { CRITERION_WEIGHTS, DEMEANOR_INFO } from "@/lib/trial/scenario";
import { decodeReport, scoreReport } from "@/lib/report";
import { TermText } from "@/components/Terms";

const CRIT_LABEL = { nitelendirme: "Nitelendirme", delil: "Delil", gerekce: "Gerekçe" } as const;
const TYPE_LABEL: Record<string, string> = {
  kismen: "Kısmen doğru",
  tuzak: "Tuzak",
  usule_aykiri: "Dosyayla çelişiyor",
  yanlis_delil: "Yanlış delil",
};

const subscribe = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};

/** Paylaşılan karneyi bağlantıdaki koddan gösterir; puan oyunla aynı motordan yeniden hesaplanır. */
export default function ReportView({
  caseId,
  title,
  level,
  trial,
  variations,
}: {
  caseId: string;
  title: string;
  level: number;
  trial: Trial;
  variations: Variation[];
}) {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash, () => "");
  const report = useMemo(() => (hash ? decodeReport(hash) : null), [hash]);
  const result = useMemo(
    () => (report && report.c === caseId && report.r === trial.role ? scoreReport(trial, report) : null),
    [report, caseId, trial],
  );

  if (!hash) return <p className="text-muted">Karne yükleniyor…</p>;
  if (!report || !result)
    return (
      <div className="rounded-xl border border-danger/40 bg-surface p-5">
        <h1 className="text-xl font-semibold">Karne okunamadı</h1>
        <p className="mt-2 text-sm text-body">
          Bağlantı eksik kopyalanmış ya da bu vakaya ait değil. Öğrenciden bağlantıyı yeniden göndermesini isteyin.
        </p>
      </div>
    );

  const whatIfQs = variations.filter((v) => v.question);
  const whatIfDone = whatIfQs.filter((v) => report.w[v.id]);
  const whatIfRight = whatIfDone.filter((v) => v.question!.options.find((o) => o.id === report.w[v.id])?.type === "dogru");

  return (
    <article className="mx-auto max-w-3xl space-y-6 rounded-2xl border border-line-strong bg-surface p-5 shadow-sm print:border-0 print:shadow-none sm:p-8">
      <header className="border-b border-line pb-4">
        <p className="text-xs uppercase tracking-[0.2em] text-subtle">HukukSim · Karne</p>
        <h1 className="mt-1 text-2xl font-semibold">{title}</h1>
        <p className="mt-1 text-sm text-body">
          {ROLE_LABELS[trial.role]} · Seviye {level} · {report.t.split("-").reverse().join(".")}
          {report.n && (
            <>
              {" "}
              · <span className="font-semibold">{report.n}</span>
            </>
          )}
        </p>
        {report.d && <p className="mt-1 text-sm text-muted">Sanığın tutumu: {DEMEANOR_INFO[report.d].label}</p>}
      </header>

      <section>
        <p className="text-4xl font-semibold text-foreground">
          {result.total}
          <span className="text-lg text-muted">/100</span>
        </p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-3">
          {(Object.keys(result.byCriterion) as (keyof typeof CRIT_LABEL)[]).map((k) => {
            const { earned, max } = result.byCriterion[k];
            return (
              <li key={k} className="rounded-lg border border-line bg-surface-muted p-3 text-sm">
                <p className="font-medium">{CRIT_LABEL[k]}</p>
                <p className="text-body">{max ? `${Math.max(0, earned)}/${max} puan` : "Bu duruşmada sorulmadı"}</p>
                <p className="text-xs text-subtle">ağırlık {CRITERION_WEIGHTS[k]}</p>
              </li>
            );
          })}
        </ul>
      </section>

      <section>
        <h2 className="text-lg font-semibold">Yanlış ya da eksik cevaplar ({result.mistakes.length})</h2>
        {result.mistakes.length === 0 ? (
          <p className="mt-1 text-sm text-success">Bütün sorularda güçlü cevap verildi.</p>
        ) : (
          <ol className="mt-2 space-y-3">
            {result.mistakes.map((m, i) => (
              <li key={i} className="break-inside-avoid rounded-lg border border-line p-3 text-sm">
                <p className="text-xs text-subtle">
                  {m.sceneTitle} · <span className="font-medium text-danger">{TYPE_LABEL[m.type] ?? m.type}</span>
                </p>
                <p className="mt-1 font-medium text-foreground">{m.prompt}</p>
                <p className="mt-1 text-body">Cevap: {m.answer}</p>
                <p className="mt-1 text-muted">
                  <TermText text={m.feedback} />
                </p>
              </li>
            ))}
          </ol>
        )}
      </section>

      {whatIfQs.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold">🔀 Ya şöyle olsaydı? (puana sayılmaz)</h2>
          <p className="mt-1 text-sm text-body">
            {whatIfDone.length === 0
              ? "Cevaplanmadı."
              : `${whatIfDone.length} sorudan ${whatIfRight.length} tanesinde güçlü cevap.`}
          </p>
          {whatIfDone.length > 0 && (
            <ul className="mt-2 space-y-1 text-sm">
              {whatIfDone.map((v) => {
                const o = v.question!.options.find((x) => x.id === report.w[v.id]);
                return (
                  <li key={v.id}>
                    {o?.type === "dogru" ? "✓" : "✗"} {v.change}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      <footer className="border-t border-line pt-4 text-xs text-subtle">
        <p>
          Puan, bağlantıdaki cevaplardan oyunla aynı puanlama motoruyla yeniden hesaplandı. Karne bir sunucuya kaydedilmez
          ve imzalı değildir. Vaka ve sorular taslaktır; hukukçu teyidi bekliyor.
        </p>
        <div className="mt-3 flex flex-wrap gap-2 print:hidden">
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded-lg bg-primary px-4 py-2 text-sm text-on-primary hover:bg-primary-hover"
          >
            🖨 Yazdır / PDF olarak kaydet
          </button>
        </div>
      </footer>
    </article>
  );
}
