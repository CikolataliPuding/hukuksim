"use client";

import Link from "next/link";
import {
  GECME_PUANI,
  KILIT_VAKA_SAYISI,
  bestForCase,
  casesToUnlock,
  isLevelUnlocked,
  type Level,
} from "@/lib/progress";
import { useProgress } from "@/lib/progress-client";

export interface CabinetCase {
  id: string;
  title: string;
  level: Level;
  tags: string[];
  verified: boolean;
  minutes: number;
  /** "Ya şöyle olsaydı?" soru sayısı */
  whatIf: number;
}

const DRAWERS: { level: Level; title: string; note: string }[] = [
  { level: 1, title: "Seviye 1 · Başlangıç", note: "Tek hukuki soru, net cevap." },
  { level: 2, title: "Seviye 2 · Orta", note: "İki-üç sorun bir arada; ceza hesabı, iştirak." },
  { level: 3, title: "Seviye 3 · İleri", note: "Genel Kurul kararları; argüman kalitesi ölçülür." },
];

export default function CaseCabinet({ cases }: { cases: CabinetCase[] }) {
  const { progress, ready, update } = useProgress();

  return (
    <div className="space-y-5">
      {DRAWERS.map((d) => {
        const list = cases.filter((c) => c.level === d.level);
        if (list.length === 0) return null;
        const unlocked = !ready || isLevelUnlocked(d.level, cases, progress);
        const missing = ready ? casesToUnlock(d.level, cases, progress) : 0;
        return (
          <section
            key={d.level}
            className="rounded-2xl border border-line-strong bg-surface-muted p-3 shadow-sm sm:p-4"
          >
            {/* Çekmece önü: etiket yuvası ve tutamak */}
            <header className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3">
              <span aria-hidden className="h-2 w-10 rounded-full bg-line-strong" />
              <h2 className="text-lg font-semibold">{d.title}</h2>
              <span className="text-sm text-subtle">{d.note}</span>
              {!unlocked && (
                <span className="ml-auto rounded-full bg-warn-bg px-3 py-1 text-xs text-warn">
                  🔒 Açmak için Seviye {d.level - 1}&apos;de {missing} vaka daha {GECME_PUANI}+ puanla
                  bitirin
                </span>
              )}
            </header>

            <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((c) => {
                const best = ready ? bestForCase(progress, c.id) : null;
                return (
                  <li
                    key={c.id}
                    className={`relative flex flex-col rounded-xl border border-line bg-surface p-4 shadow-sm transition ${
                      unlocked ? "hover:-translate-y-0.5 hover:shadow-md" : "border-dashed bg-surface-muted"
                    }`}
                  >
                    {/* Dosya sırtı */}
                    <span aria-hidden className="absolute inset-y-3 left-0 w-1 rounded-r bg-accent" />
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-lg font-semibold leading-snug">{c.title}</h3>
                      {best !== null && (
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
                            best >= GECME_PUANI ? "bg-info-bg text-info" : "bg-surface-muted text-muted"
                          }`}
                          title="En yüksek puanınız"
                        >
                          ★ {best}
                        </span>
                      )}
                    </div>
                    <ul className="mt-2 flex flex-wrap gap-1.5">
                      {c.whatIf > 0 && (
                        <li
                          className="rounded bg-info-bg px-2 py-0.5 text-xs font-medium text-info"
                          title={`${c.whatIf} ek soru: olgu değişirse sonuç ne olurdu?`}
                        >
                          🔀 Ya şöyle olsaydı?
                        </li>
                      )}
                      {c.tags.slice(0, 3).map((t) => (
                        <li key={t} className="rounded bg-surface-muted px-2 py-0.5 text-xs text-muted">
                          {t}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-3 text-xs text-subtle">
                      ⏱ ~{c.minutes} dk{!c.verified && " · taslak, hukukçu onayı bekliyor"}
                    </p>
                    <div className="mt-auto pt-4">
                      {unlocked ? (
                        <Link
                          href={`/vaka/${c.id}`}
                          className="inline-block rounded-lg bg-primary px-4 py-2 text-sm text-on-primary hover:bg-primary-hover"
                        >
                          Dosyayı aç
                        </Link>
                      ) : (
                        <span className="inline-block rounded-lg border border-line px-4 py-2 text-sm text-subtle">
                          🔒 Kilitli
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      {ready && (
        <label className="flex items-center gap-2 text-sm text-subtle">
          <input
            type="checkbox"
            checked={progress.unlockAll}
            onChange={(e) => update((p) => ({ ...p, unlockAll: e.target.checked }))}
          />
          Tüm seviyeleri aç (hoca / deneme modu). Normalde Seviye N+1, Seviye N&apos;de{" "}
          {KILIT_VAKA_SAYISI} vaka {GECME_PUANI}+ puanla bitirilince açılır.
        </label>
      )}
    </div>
  );
}
