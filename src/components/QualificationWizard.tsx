"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { PublicCase } from "@/lib/cases/repository";
import type { Wizard } from "@/lib/cases/schema";
import { WIZARD_STEPS, checkStep, stepScore, wizardScore, type StepResult } from "@/lib/wizard";
import { orderOptions } from "@/lib/trial/scenario";
import LawSearch from "@/components/LawSearch";
import EvidenceTagBadges from "@/components/EvidenceTagBadges";
import { useEvidenceTags } from "@/lib/progress-client";

/**
 * NİTELENDİRME SİHİRBAZI: fiil → kast/taksir → hukuka uygunluk → kusur → suç tipi.
 * Her adımda seçim + gerekçe delili; "Kontrol et" ile anında açıklama (alıştırma aracı).
 */
export default function QualificationWizard({ caseData, wizard }: { caseData: PublicCase; wizard: Wizard }) {
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const [evidence, setEvidence] = useState<string[]>([]);
  const [results, setResults] = useState<StepResult[]>([]);
  const [tags] = useEvidenceTags(caseData.id);

  const finished = results.length === WIZARD_STEPS.length;
  const meta = WIZARD_STEPS[Math.min(index, WIZARD_STEPS.length - 1)];
  const step = wizard[meta.key];
  const checked = results[index];

  const options = useMemo(
    () =>
      orderOptions(
        step.options.map((o, i) => ({ ...o, id: String(i) })),
        `${caseData.id}/${meta.key}`,
      ),
    [step, caseData.id, meta.key],
  );

  function check() {
    if (choice === null || evidence.length === 0) return;
    const r = checkStep(meta.key, step, choice, evidence);
    setResults((rs) => [...rs.slice(0, index), r]);
  }

  function next() {
    setIndex((i) => i + 1);
    setChoice(null);
    setEvidence([]);
  }

  function restart() {
    setIndex(0);
    setChoice(null);
    setEvidence([]);
    setResults([]);
  }

  const evidenceTitle = (id: string) => caseData.evidence.find((e) => e.id === id)?.title ?? id;

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm text-subtle">
          <Link href={`/vaka/${caseData.id}`} className="hover:text-foreground">
            {caseData.title}
          </Link>{" "}
          · Seviye {caseData.level}
        </p>
        <h1 className="mt-1 text-3xl font-semibold">Nitelendirme sihirbazı</h1>
        <p className="mt-1 max-w-3xl text-sm text-muted">
          Ceza hukukundaki düşünme sırasını adım adım yürütün. Her adımda bir seçim yapın ve onu dosyadaki bir
          delille gerekçelendirin.
        </p>
        {!wizard.verified && (
          <p className="mt-2 rounded-lg bg-warn-bg px-3 py-1.5 text-xs text-warn">
            Taslak — seçenekler ve açıklamalar henüz hukukçu tarafından onaylanmadı.
          </p>
        )}
      </div>

      {/* Adım çubuğu */}
      <ol className="grid grid-cols-5 gap-1" aria-label="Sihirbaz adımları">
        {WIZARD_STEPS.map((s, i) => {
          const r = results[i];
          const state = r ? (stepScore(r) === 1 ? "ok" : stepScore(r) > 0 ? "half" : "bad") : i === index ? "now" : "todo";
          return (
            <li key={s.key} aria-current={i === index && !finished ? "step" : undefined}>
              <div
                className={`h-1.5 rounded-full ${
                  state === "ok" ? "bg-success" : state === "half" ? "bg-warn" : state === "bad" ? "bg-danger" : state === "now" ? "bg-primary" : "bg-line"
                }`}
              />
              <p className={`mt-1 truncate text-[11px] sm:text-xs ${i === index && !finished ? "font-semibold text-foreground" : "text-subtle"}`}>
                {i + 1}. {s.title}
              </p>
            </li>
          );
        })}
      </ol>

      <div className="grid gap-5 md:grid-cols-[1fr_260px] lg:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-4">
          {!finished ? (
            <section className="space-y-4 rounded-2xl border border-line-strong bg-surface p-4 shadow-sm sm:p-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-accent">
                  Adım {index + 1} / {WIZARD_STEPS.length} · {meta.title}
                </p>
                <h2 className="mt-1 text-xl font-semibold">{step.prompt}</h2>
                <p className="mt-1 text-sm text-subtle">{meta.hint}</p>
              </div>

              <div role="radiogroup" className="space-y-2">
                {options.map((o) => {
                  const i = Number(o.id);
                  const picked = (checked ? checked.optionIndex : choice) === i;
                  const reveal = checked && (picked || o.correct);
                  return (
                    <button
                      key={o.id}
                      role="radio"
                      aria-checked={picked}
                      disabled={!!checked}
                      onClick={() => setChoice(i)}
                      className={`flex w-full gap-3 rounded-xl border bg-surface p-3 text-left text-sm transition ${
                        reveal
                          ? o.correct
                            ? "border-success bg-success-bg"
                            : "border-danger bg-danger-bg"
                          : picked
                            ? "border-primary ring-2 ring-primary/30"
                            : "border-line-strong enabled:hover:border-primary"
                      }`}
                    >
                      <span
                        aria-hidden
                        className={`mt-0.5 h-4 w-4 shrink-0 rounded-full border ${picked ? "border-primary bg-primary" : "border-line-strong"}`}
                      />
                      <span className="text-body">
                        {o.text}
                        {reveal && <span className="mt-1 block text-xs text-muted">{o.feedback}</span>}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div>
                <p className="text-sm font-medium text-foreground">Gerekçe delili (bir ya da birkaç):</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {caseData.evidence.map((e) => {
                    const on = (checked ? checked.evidenceIds : evidence).includes(e.id);
                    const accepted = checked?.acceptedEvidence.includes(e.id);
                    return (
                      <button
                        key={e.id}
                        disabled={!!checked}
                        aria-pressed={on}
                        onClick={() =>
                          setEvidence((ev) => (ev.includes(e.id) ? ev.filter((x) => x !== e.id) : [...ev, e.id]))
                        }
                        className={`rounded-lg border px-2.5 py-1.5 text-left text-xs ${
                          checked && accepted
                            ? "border-success bg-success-bg text-success"
                            : on
                              ? "border-primary bg-primary text-on-primary"
                              : "border-line-strong bg-surface text-muted enabled:hover:border-primary"
                        }`}
                      >
                        <span className="font-semibold">{e.id}</span> · {e.title}
                      </button>
                    );
                  })}
                </div>
              </div>

              {!checked ? (
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs text-subtle">
                    {choice === null ? "Bir seçenek seçin." : evidence.length === 0 ? "En az bir delil seçin." : "Hazır."}
                  </p>
                  <button
                    onClick={check}
                    disabled={choice === null || evidence.length === 0}
                    className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary enabled:hover:bg-primary-hover disabled:opacity-40"
                  >
                    Kontrol et
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="grid gap-2 text-sm sm:grid-cols-2">
                    <p className={`rounded-lg px-3 py-2 ${checked.optionCorrect ? "bg-success-bg text-success" : "bg-danger-bg text-danger"}`}>
                      {checked.optionCorrect ? "✓ Seçim doğru" : "✗ Seçim hatalı"}
                    </p>
                    <p className={`rounded-lg px-3 py-2 ${checked.evidenceOk ? "bg-success-bg text-success" : "bg-danger-bg text-danger"}`}>
                      {checked.evidenceOk
                        ? "✓ Gerekçe delili uygun"
                        : `✗ Gerekçe zayıf — beklenen: ${checked.acceptedEvidence.join(" veya ")}`}
                    </p>
                  </div>
                  <p className="rounded-lg bg-info-bg p-3 text-sm text-info">{checked.explanation}</p>
                  <div className="flex justify-end">
                    <button
                      onClick={next}
                      className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary-hover"
                    >
                      {index + 1 < WIZARD_STEPS.length ? "Sonraki adım →" : "Sonucu gör"}
                    </button>
                  </div>
                </div>
              )}
            </section>
          ) : (
            <section className="space-y-4 rounded-2xl border-2 border-primary bg-surface p-4 sm:p-6">
              <h2 className="text-2xl font-semibold">Nitelendirme: {wizardScore(results)}/100</h2>
              <ol className="space-y-2">
                {results.map((r, i) => {
                  const st = wizard[r.key];
                  return (
                    <li key={r.key} className="rounded-lg border border-line p-3 text-sm">
                      <p className="text-xs uppercase tracking-wide text-subtle">
                        {i + 1}. {WIZARD_STEPS[i].title}
                      </p>
                      <p className="mt-0.5 text-body">
                        <span className={r.optionCorrect ? "text-success" : "text-danger"}>{r.optionCorrect ? "✓" : "✗"}</span>{" "}
                        {st.options[r.optionIndex].text}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        Gerekçe: {r.evidenceIds.map(evidenceTitle).join(", ")}{" "}
                        <span className={r.evidenceOk ? "text-success" : "text-danger"}>{r.evidenceOk ? "✓" : "✗"}</span>
                      </p>
                    </li>
                  );
                })}
              </ol>
              <p className="text-xs text-subtle">Puan: doğru seçim %70, uygun gerekçe delili %30 (taslak ağırlıklar).</p>
              <div className="flex flex-wrap gap-2">
                <button onClick={restart} className="rounded-lg border border-line-strong px-4 py-2 text-sm hover:bg-surface-muted">
                  Baştan
                </button>
                {caseData.roles.map((r) => (
                  <Link
                    key={r}
                    href={`/durusma/${caseData.id}/${r}`}
                    className="rounded-lg bg-primary px-4 py-2 text-sm text-on-primary hover:bg-primary-hover"
                  >
                    Duruşmaya çık — {r === "savci" ? "Savcı" : "Müdafi"}
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="space-y-4 md:sticky md:top-4 md:self-start">
          <div className="rounded-2xl border border-line bg-surface-muted p-3">
            <LawSearch compact />
          </div>
          <details className="rounded-2xl border border-line bg-surface-muted p-3">
            <summary className="cursor-pointer text-sm font-semibold uppercase tracking-wide text-subtle">📁 Delil dosyası</summary>
            <ul className="mt-2 space-y-2">
              {caseData.evidence.map((e) => (
                <li key={e.id} className="rounded-lg border border-line bg-surface p-2 text-sm">
                  <p className="font-medium">
                    <span className="text-accent">{e.id}</span> · {e.title}
                  </p>
                  <EvidenceTagBadges tag={tags[e.id]} size="sm" />
                  <p className="mt-1 text-xs text-muted">{e.content}</p>
                </li>
              ))}
            </ul>
          </details>
        </aside>
      </div>
    </div>
  );
}
