"use client";

import { useState } from "react";
import type { PublicCase } from "@/lib/cases/repository";
import {
  getPhase,
  nextPhase,
  opponentOf,
  PHASES,
  ROLE_LABELS,
  type Emotion,
  type PhaseId,
  type StudentRole,
  type TrialMessage,
} from "@/lib/trial/phases";

const EMOTION_ICON: Record<Emotion, string> = {
  sakin: "🙂",
  sinirli: "😠",
  saskin: "😮",
  gergin: "😬",
  uzgun: "😔",
};

interface VerdictResponse {
  mock?: boolean;
  sentence: { text: string };
  verdict: {
    text: string;
    scores: { nitelendirme: number; delil: number; gerekce: number };
    feedback: string[];
  };
}

export default function TrialRoom({ caseData, role }: { caseData: PublicCase; role: StudentRole }) {
  const [phase, setPhase] = useState<PhaseId>("iddianame");
  const [messages, setMessages] = useState<TrialMessage[]>([]);
  const [input, setInput] = useState("");
  const [addressee, setAddressee] = useState(caseData.characters[0]?.id ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verdict, setVerdict] = useState<VerdictResponse | null>(null);

  const current = getPhase(phase);
  const opponent = opponentOf(role);

  const speakerName = (id: string) =>
    caseData.characters.find((c) => c.id === id)?.name ??
    (id === "savci" || id === "mudafi" ? ROLE_LABELS[id] : id === "hakim" ? "Hâkim" : id);

  async function call(body: Record<string, unknown>) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/trial", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caseId: caseData.id,
          role,
          phase,
          history: messages.map(({ from, speaker, text }) => ({ from, speaker, text })),
          ...body,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Bir hata oluştu");
      return data;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Bir hata oluştu");
      return null;
    } finally {
      setLoading(false);
    }
  }

  async function send(text: string) {
    if (!text.trim()) return;
    const mine: TrialMessage = { from: "ogrenci", speaker: role, text };
    setMessages((m) => [...m, mine]);
    setInput("");
    const data = await call({ message: text, addressee });
    if (data?.reply) setMessages((m) => [...m, { from: "ai", ...data.reply }]);
  }

  async function advance() {
    const next = nextPhase(phase);
    if (!next) return;
    setPhase(next);
    if (next === "hukum") {
      setLoading(true);
      const res = await fetch("/api/trial", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caseId: caseData.id,
          role,
          phase: "hukum",
          history: messages.map(({ from, speaker, text }) => ({ from, speaker, text })),
        }),
      });
      setLoading(false);
      if (res.ok) setVerdict(await res.json());
      else setError("Hüküm alınamadı");
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
      <div className="space-y-4">
        <div>
          <p className="text-sm text-stone-500">
            {caseData.title} · Rolünüz: <strong>{ROLE_LABELS[role]}</strong> · Karşı taraf:{" "}
            {ROLE_LABELS[opponent]} (yapay zekâ)
          </p>
          <ol className="mt-3 flex flex-wrap gap-2 text-xs">
            {PHASES.map((p) => (
              <li
                key={p.id}
                className={`rounded-full px-3 py-1 ${p.id === phase ? "bg-stone-900 text-white" : "bg-stone-200 text-stone-600"}`}
              >
                {p.title}
              </li>
            ))}
          </ol>
          <p className="mt-3 rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-900">
            🎯 {current.goal}
          </p>
        </div>

        {phase === "iddianame" && (
          <div className="rounded-xl border border-stone-200 bg-white p-5 text-stone-700">
            {caseData.narrative}
          </div>
        )}

        <div className="min-h-64 space-y-3 rounded-xl border border-stone-200 bg-white p-4">
          {messages.length === 0 && phase !== "iddianame" && (
            <p className="text-sm text-stone-400">Henüz konuşma yok.</p>
          )}
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.from === "ogrenci" ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm ${m.from === "ogrenci" ? "bg-stone-900 text-white" : "bg-stone-100"}`}
              >
                <p className="mb-1 text-xs opacity-70">
                  {m.emotion && EMOTION_ICON[m.emotion]} {speakerName(m.speaker)}
                </p>
                <p>{m.text}</p>
                {!!m.citedEvidence?.length && (
                  <p className="mt-1 text-xs opacity-70">📎 {m.citedEvidence.join(", ")}</p>
                )}
              </div>
            </div>
          ))}
          {loading && <p className="text-sm text-stone-400">Yazıyor…</p>}
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        {current.addressees !== "yok" && (
          <form
            className="flex flex-col gap-2 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
          >
            {current.addressees === "karakterler" && (
              <select
                value={addressee}
                onChange={(e) => setAddressee(e.target.value)}
                className="rounded-lg border border-stone-300 bg-white px-2 py-2 text-sm"
              >
                {caseData.characters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.role})
                  </option>
                ))}
              </select>
            )}
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                current.addressees === "karakterler" ? "Sorunuzu yazın…" : "Beyanınızı yazın…"
              }
              className="flex-1 rounded-lg border border-stone-300 px-3 py-2 text-sm"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-stone-900 px-4 py-2 text-sm text-white disabled:opacity-50"
            >
              Gönder
            </button>
            {current.addressees === "karsi_taraf" && (
              <button
                type="button"
                disabled={loading}
                onClick={() => send("İtiraz ediyorum, Sayın Hâkim.")}
                className="rounded-lg border border-red-300 px-4 py-2 text-sm text-red-700"
              >
                İtiraz!
              </button>
            )}
          </form>
        )}

        {phase !== "hukum" && (
          <button
            onClick={advance}
            disabled={loading}
            className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm hover:bg-stone-50"
          >
            Sonraki aşama →
          </button>
        )}

        {verdict && (
          <section className="space-y-3 rounded-xl border-2 border-stone-900 bg-white p-5">
            <h2 className="text-lg font-semibold">Hüküm</h2>
            <p className="text-stone-700">{verdict.verdict.text}</p>
            <p className="text-sm">
              Ceza (kural motoru): <strong>{verdict.sentence.text}</strong>
            </p>
            <div className="grid grid-cols-3 gap-2 text-center text-sm">
              <Score label="Nitelendirme" value={verdict.verdict.scores.nitelendirme} max={30} />
              <Score label="Delil" value={verdict.verdict.scores.delil} max={25} />
              <Score label="Gerekçe" value={verdict.verdict.scores.gerekce} max={25} />
            </div>
            <ul className="list-disc space-y-1 pl-5 text-sm text-stone-700">
              {verdict.verdict.feedback.map((f, i) => (
                <li key={i}>{f}</li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <aside className="space-y-3">
        <h2 className="font-semibold">📁 Delil dosyası</h2>
        {caseData.evidence.map((e) => (
          <details key={e.id} className="rounded-lg border border-stone-200 bg-white p-3 text-sm">
            <summary className="cursor-pointer font-medium">
              {e.id} · {e.title}
            </summary>
            <p className="mt-2 text-stone-600">{e.content}</p>
            {current.addressees === "karsi_taraf" && (
              <button
                disabled={loading}
                onClick={() => send(`${e.id} numaralı delili sunuyorum: ${e.title}.`)}
                className="mt-2 rounded border border-stone-300 px-2 py-1 text-xs hover:bg-stone-50"
              >
                Delil sun
              </button>
            )}
          </details>
        ))}
      </aside>
    </div>
  );
}

function Score({ label, value, max }: { label: string; value: number; max: number }) {
  return (
    <div className="rounded-lg bg-stone-100 p-2">
      <p className="text-xs text-stone-500">{label}</p>
      <p className="font-semibold">
        {value}/{max}
      </p>
    </div>
  );
}
