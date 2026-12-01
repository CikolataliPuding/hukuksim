"use client";

import { useState } from "react";
import Link from "next/link";
import type { PublicCase } from "@/lib/cases/repository";
import type { SentencingStep } from "@/lib/cases/schema";
import { STEP_LABELS, STEP_ORDER, calculate, formatDuration, fromDays, toDays } from "@/lib/sentencing/engine";
import LawSearch from "@/components/LawSearch";

/**
 * CEZA ŞERİDİ — hesap soldan sağa (telefonda yukarıdan aşağı) bloklar hâlinde ilerler.
 * Her bloğun altında o ana kadarki süre görünür; TCK m.61 sırası bozulursa blok kırmızıya döner.
 * Bloklar sürükle-bırak (masaüstü) ya da ok düğmeleri (dokunmatik) ile yer değiştirir.
 * Hesap tamamen kural motorundan gelir; "Kontrol et" doğru hesabı sunucudan ister.
 */

type Step = Pick<SentencingStep, "kind" | "direction" | "fraction">;

interface TraceRow {
  label: string;
  article: string;
  operation: string;
  before: string;
  after: string;
  rationale: string;
}
interface CheckResponse {
  correct: boolean;
  feedback: string[];
  student: { final: string; trace: TraceRow[] };
  expected: { base: string; baseRationale: string; final: string; trace: TraceRow[] };
}

/** Sık kullanılan kesirler; özel değer de girilebilir. */
const FRACTIONS: [number, number][] = [
  [1, 6], [1, 4], [1, 3], [1, 2], [2, 3], [3, 4], [1, 1],
];

const DEFAULT_DIRECTION: Record<Step["kind"], Step["direction"]> = {
  nitelikli_artirim: "artir",
  nitelikli_indirim: "indir",
  tesebbus: "indir",
  istirak: "indir",
  zincirleme: "artir",
  haksiz_tahrik: "indir",
  yas_kucuklugu: "indir",
  akil_hastaligi: "indir",
  takdiri_indirim: "indir",
};

export default function SentencingWorkshop({ caseData }: { caseData: PublicCase }) {
  const [base, setBase] = useState({ years: 0, months: 6, days: 0 });
  const [steps, setSteps] = useState<Step[]>([]);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [result, setResult] = useState<CheckResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const baseDays = toDays(base);
  const normalized = fromDays(baseDays);
  const overflow = base.months >= 12 || base.days >= 30;
  const live = calculate(
    baseDays,
    steps.map((s) => ({ ...s, article: "-", rationale: "-" })),
  );
  const badIndexes = new Set(live.orderErrors.map((e) => e.index));

  const update = (i: number, patch: Partial<Step>) => {
    setResult(null);
    setSteps((s) => s.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  };
  const moveTo = (from: number, to: number) => {
    if (to < 0 || to >= steps.length || from === to) return;
    setResult(null);
    setSteps((s) => {
      const t = [...s];
      const [x] = t.splice(from, 1);
      t.splice(to, 0, x);
      return t;
    });
  };
  const add = (kind: Step["kind"]) => {
    setResult(null);
    setSteps((s) => [...s, { kind, direction: DEFAULT_DIRECTION[kind], fraction: [1, 4] }]);
  };

  async function check() {
    setError(null);
    try {
      const res = await fetch("/api/sentencing/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caseId: caseData.id, baseDays, steps }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Kontrol edilemedi");
      setResult(await res.json());
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const num = "w-16 rounded-md border border-line-strong bg-surface px-2 py-1.5 text-center";

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm text-subtle">
          <Link href={`/vaka/${caseData.id}`} className="hover:text-foreground">
            {caseData.title}
          </Link>{" "}
          · Ceza hesaplama atölyesi
        </p>
        <h1 className="mt-1 text-3xl font-semibold">Ceza şeridi</h1>
        <p className="mt-1 max-w-3xl text-sm text-muted">
          Temel cezayı girin, artırım ve indirimleri bloklar hâlinde ekleyin. Her bloğun altında o ana kadarki
          süre görünür. TCK m.61 sırası bozulursa blok kırmızıya döner. Blokları sürükleyerek ya da oklarla
          yer değiştirin.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_280px]">
        <div className="min-w-0 space-y-4">
          {/* Şerit */}
          <ol className="flex flex-col gap-2 md:flex-row md:items-stretch md:overflow-x-auto md:pb-2">
            {/* Temel ceza */}
            <li className="flex shrink-0 flex-col rounded-xl border-2 border-primary bg-surface p-3 shadow-sm md:w-52">
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">Temel ceza</p>
              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-sm">
                <input aria-label="yıl" type="number" min={0} className={num} value={base.years}
                  onChange={(e) => { setResult(null); setBase({ ...base, years: Math.max(0, +e.target.value) }); }} /> yıl
                <input aria-label="ay" type="number" min={0} className={num} value={base.months}
                  onChange={(e) => { setResult(null); setBase({ ...base, months: Math.max(0, +e.target.value) }); }} /> ay
                <input aria-label="gün" type="number" min={0} className={num} value={base.days}
                  onChange={(e) => { setResult(null); setBase({ ...base, days: Math.max(0, +e.target.value) }); }} /> gün
              </div>
              {overflow && (
                <p className="mt-2 rounded bg-warn-bg px-2 py-1 text-xs text-warn">
                  Ay 12&apos;yi, gün 30&apos;u aşamaz: {formatDuration(baseDays)} olarak okunur.
                </p>
              )}
              <p className="mt-auto pt-2 text-sm font-semibold text-foreground">= {formatDuration(toDays(normalized))}</p>
            </li>

            {steps.map((s, i) => {
              const bad = badIndexes.has(i);
              const row = live.trace[i];
              return (
                <li
                  key={i}
                  draggable
                  onDragStart={() => setDragIndex(i)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIndex !== null) moveTo(dragIndex, i);
                    setDragIndex(null);
                  }}
                  onDragEnd={() => setDragIndex(null)}
                  className="flex shrink-0 flex-col md:flex-row md:items-stretch"
                >
                  <span aria-hidden className="self-center px-1 text-lg text-subtle md:py-0">
                    <span className="md:hidden">↓</span>
                    <span className="hidden md:inline">→</span>
                  </span>
                  <div
                    className={`flex flex-col rounded-xl border-2 p-3 shadow-sm md:w-56 ${
                      bad ? "border-danger bg-danger-bg" : "border-line-strong bg-surface"
                    } ${dragIndex === i ? "opacity-50" : ""}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="cursor-grab text-subtle" title="Sürükleyin" aria-hidden>
                        ⠿
                      </span>
                      <span className="text-xs text-subtle">Adım {i + 1}</span>
                      <button
                        onClick={() => { setResult(null); setSteps(steps.filter((_, j) => j !== i)); }}
                        className="rounded px-1.5 text-sm text-danger hover:bg-danger-bg"
                        aria-label={`Adım ${i + 1}'i sil`}
                      >
                        ✕
                      </button>
                    </div>
                    <select
                      value={s.kind}
                      onChange={(e) => update(i, { kind: e.target.value as Step["kind"] })}
                      className="mt-2 rounded-md border border-line-strong bg-surface px-2 py-1.5 text-sm font-medium"
                    >
                      {STEP_ORDER.map((k) => (
                        <option key={k} value={k}>
                          {STEP_LABELS[k]}
                        </option>
                      ))}
                    </select>
                    <div className="mt-2 grid grid-cols-2 gap-1 text-xs">
                      {(["artir", "indir"] as const).map((d) => (
                        <button
                          key={d}
                          onClick={() => update(i, { direction: d })}
                          aria-pressed={s.direction === d}
                          className={`rounded-md border px-2 py-1.5 ${
                            s.direction === d ? "border-primary bg-primary text-on-primary" : "border-line-strong"
                          }`}
                        >
                          {d === "artir" ? "+ artır" : "− indir"}
                        </button>
                      ))}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1 text-xs">
                      {FRACTIONS.map(([n, d]) => (
                        <button
                          key={`${n}/${d}`}
                          onClick={() => update(i, { fraction: [n, d] })}
                          aria-pressed={s.fraction?.[0] === n && s.fraction?.[1] === d}
                          className={`min-w-10 rounded-md border px-1.5 py-1 ${
                            s.fraction?.[0] === n && s.fraction?.[1] === d
                              ? "border-accent bg-accent text-on-accent"
                              : "border-line-strong"
                          }`}
                        >
                          {n}/{d}
                        </button>
                      ))}
                    </div>
                    <div className="mt-auto flex items-end justify-between gap-2 pt-3">
                      <div>
                        <p className="text-[11px] uppercase tracking-wide text-subtle">Bu adımdan sonra</p>
                        <p className="text-sm font-semibold text-foreground">{row ? formatDuration(row.after) : "—"}</p>
                      </div>
                      <div className="flex gap-1">
                        <button
                          onClick={() => moveTo(i, i - 1)}
                          disabled={i === 0}
                          aria-label="Öne al"
                          className="h-9 w-9 rounded-md border border-line-strong disabled:opacity-30"
                        >
                          <span className="md:hidden">↑</span>
                          <span className="hidden md:inline">←</span>
                        </button>
                        <button
                          onClick={() => moveTo(i, i + 1)}
                          disabled={i === steps.length - 1}
                          aria-label="Geriye al"
                          className="h-9 w-9 rounded-md border border-line-strong disabled:opacity-30"
                        >
                          <span className="md:hidden">↓</span>
                          <span className="hidden md:inline">→</span>
                        </button>
                      </div>
                    </div>
                    {bad && (
                      <p className="mt-2 text-xs font-medium text-danger">
                        Sıra hatası: {STEP_LABELS[s.kind]} daha önce uygulanmalı (TCK m.61).
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>

          {/* Blok ekle */}
          <section className="rounded-xl border border-dashed border-line-strong bg-surface-muted p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-subtle">+ Blok ekle</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {STEP_ORDER.map((k) => (
                <button
                  key={k}
                  onClick={() => add(k)}
                  className="rounded-full border border-line-strong bg-surface px-3 py-1.5 text-xs hover:border-primary"
                >
                  {STEP_LABELS[k]}
                </button>
              ))}
            </div>
          </section>

          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface p-3">
            <p className="text-sm text-muted">
              Sonuç: <span className="text-lg font-semibold text-foreground">{formatDuration(live.finalDays)}</span>
            </p>
            <button
              onClick={check}
              className="ml-auto rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary-hover"
            >
              Hesabı kontrol et
            </button>
          </div>
          {error && <p className="text-sm text-danger">{error}</p>}

          {result && (
            <section className="space-y-4 rounded-2xl border-2 border-primary bg-surface p-4 sm:p-5">
              <p className={`text-lg font-semibold ${result.correct ? "text-success" : "text-danger"}`}>
                {result.correct ? "✓ Doğru hesap!" : "✗ Hesapta hata var"} — sizin sonucunuz {result.student.final}
              </p>
              {!!result.feedback.length && (
                <ul className="list-disc space-y-1 pl-5 text-sm text-body">
                  {result.feedback.map((f, i) => (
                    <li key={i}>{f}</li>
                  ))}
                </ul>
              )}
              <div>
                <h2 className="text-lg font-semibold">Doğru şerit</h2>
                <p className="text-sm text-muted">
                  Temel ceza: {result.expected.base} — {result.expected.baseRationale}
                </p>
                <ol className="mt-3 flex flex-col gap-2 md:flex-row md:flex-wrap">
                  {result.expected.trace.map((r, i) => (
                    <li key={i} className="rounded-xl border border-line bg-surface-muted p-3 text-sm md:w-52" title={r.rationale}>
                      <p className="font-medium">{r.label}</p>
                      <p className="text-xs text-subtle">
                        m.{r.article} · {r.operation}
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        {r.before} → <span className="font-semibold text-foreground">{r.after}</span>
                      </p>
                    </li>
                  ))}
                </ol>
                <p className="mt-3 font-semibold">Sonuç ceza: {result.expected.final}</p>
                <p className="mt-1 text-xs text-warn">Oranlar ve temel ceza taslaktır; hukukçu teyidi bekliyor.</p>
              </div>
            </section>
          )}
        </div>

        <aside className="lg:sticky lg:top-4 lg:self-start">
          <div className="rounded-2xl border border-line bg-surface-muted p-3">
            <LawSearch compact initial="61" />
          </div>
        </aside>
      </div>
    </div>
  );
}
