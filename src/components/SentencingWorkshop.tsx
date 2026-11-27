"use client";

import { useState } from "react";
import type { PublicCase } from "@/lib/cases/repository";
import type { SentencingStep } from "@/lib/cases/schema";
import { STEP_LABELS, toDays } from "@/lib/sentencing/engine";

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

const KINDS = Object.keys(STEP_LABELS) as Step["kind"][];

export default function SentencingWorkshop({ caseData }: { caseData: PublicCase }) {
  const [base, setBase] = useState({ years: 0, months: 6, days: 0 });
  const [steps, setSteps] = useState<Step[]>([]);
  const [result, setResult] = useState<CheckResponse | null>(null);

  const update = (i: number, patch: Partial<Step>) =>
    setSteps((s) => s.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const move = (i: number, d: -1 | 1) =>
    setSteps((s) => {
      const t = [...s];
      const j = i + d;
      if (j < 0 || j >= t.length) return s;
      [t[i], t[j]] = [t[j], t[i]];
      return t;
    });

  async function check() {
    const res = await fetch("/api/sentencing/check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ caseId: caseData.id, baseDays: toDays(base), steps }),
    });
    setResult(await res.json());
  }

  const num = "w-16 rounded border border-stone-300 px-2 py-1";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Ceza hesaplama atölyesi — {caseData.title}</h1>
        <p className="mt-1 text-sm text-stone-600">
          Temel cezayı girin, artırım ve indirimleri doğru sırayla ekleyin. Hesap kural motoruyla
          kontrol edilir.
        </p>
      </div>

      <section className="rounded-xl border border-stone-200 bg-white p-4">
        <h2 className="font-semibold">1. Temel ceza</h2>
        <div className="mt-2 flex items-center gap-2 text-sm">
          <input type="number" min={0} className={num} value={base.years}
            onChange={(e) => setBase({ ...base, years: +e.target.value })} /> yıl
          <input type="number" min={0} className={num} value={base.months}
            onChange={(e) => setBase({ ...base, months: +e.target.value })} /> ay
          <input type="number" min={0} className={num} value={base.days}
            onChange={(e) => setBase({ ...base, days: +e.target.value })} /> gün
        </div>
      </section>

      <section className="rounded-xl border border-stone-200 bg-white p-4">
        <h2 className="font-semibold">2. Artırım ve indirimler (sırayla)</h2>
        <ol className="mt-3 space-y-2">
          {steps.map((s, i) => (
            <li key={i} className="flex flex-wrap items-center gap-2 text-sm">
              <span className="w-6 text-stone-500">{i + 1}.</span>
              <select value={s.kind} className="rounded border border-stone-300 px-2 py-1"
                onChange={(e) => update(i, { kind: e.target.value as Step["kind"] })}>
                {KINDS.map((k) => <option key={k} value={k}>{STEP_LABELS[k]}</option>)}
              </select>
              <select value={s.direction} className="rounded border border-stone-300 px-2 py-1"
                onChange={(e) => update(i, { direction: e.target.value as Step["direction"] })}>
                <option value="artir">artır</option>
                <option value="indir">indir</option>
              </select>
              <input type="number" min={1} className={num} value={s.fraction[0]}
                onChange={(e) => update(i, { fraction: [+e.target.value || 1, s.fraction[1]] })} />
              /
              <input type="number" min={1} className={num} value={s.fraction[1]}
                onChange={(e) => update(i, { fraction: [s.fraction[0], +e.target.value || 1] })} />
              <button onClick={() => move(i, -1)} className="px-1">↑</button>
              <button onClick={() => move(i, 1)} className="px-1">↓</button>
              <button onClick={() => setSteps(steps.filter((_, j) => j !== i))}
                className="text-red-600">Sil</button>
            </li>
          ))}
        </ol>
        <button
          onClick={() => setSteps([...steps, { kind: "haksiz_tahrik", direction: "indir", fraction: [1, 4] }])}
          className="mt-3 rounded border border-stone-300 px-3 py-1 text-sm hover:bg-stone-50"
        >
          + Adım ekle
        </button>
      </section>

      <button onClick={check} className="rounded-lg bg-stone-900 px-4 py-2 text-white">
        Hesabı kontrol et
      </button>

      {result && (
        <section className="space-y-4 rounded-xl border-2 border-stone-900 bg-white p-5">
          <p className={`font-semibold ${result.correct ? "text-green-700" : "text-red-700"}`}>
            {result.correct ? "✅ Doğru!" : "❌ Hesapta hata var"} — Sizin sonucunuz:{" "}
            {result.student.final}
          </p>
          {!!result.feedback.length && (
            <ul className="list-disc pl-5 text-sm">
              {result.feedback.map((f, i) => <li key={i}>{f}</li>)}
            </ul>
          )}
          <div>
            <h3 className="font-semibold">Doğru hesap</h3>
            <p className="text-sm text-stone-600">
              Temel ceza: {result.expected.base} — {result.expected.baseRationale}
            </p>
            <table className="mt-2 w-full text-left text-sm">
              <thead className="text-stone-500">
                <tr><th>Adım</th><th>Madde</th><th>İşlem</th><th>Önce</th><th>Sonra</th></tr>
              </thead>
              <tbody>
                {result.expected.trace.map((r, i) => (
                  <tr key={i} className="border-t border-stone-100" title={r.rationale}>
                    <td>{r.label}</td><td>{r.article}</td><td>{r.operation}</td>
                    <td>{r.before}</td><td>{r.after}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 font-semibold">Sonuç ceza: {result.expected.final}</p>
          </div>
        </section>
      )}
    </div>
  );
}
