"use client";

import { useId, useState } from "react";
import { LAW_SOURCES, searchArticles } from "@/lib/law/articles";

/** TCK / CMK madde arama kutusu. Özet gösterir; tam metin için resmî kaynağa bağlanır. */
export default function LawSearch({ compact = false, initial = "" }: { compact?: boolean; initial?: string }) {
  const [q, setQ] = useState(initial);
  const [open, setOpen] = useState<string | null>(null);
  const id = useId();
  const results = searchArticles(q).slice(0, compact ? 6 : 50);

  return (
    <section aria-labelledby={id} className="space-y-2">
      <h2 id={id} className="text-sm font-semibold uppercase tracking-wide text-subtle">
        📖 Madde ara
      </h2>
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="ör. 29, 86/2, cmk 223, tahrik…"
        className="w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm text-body placeholder:text-subtle"
      />
      {results.length === 0 ? (
        <p className="text-sm text-subtle">Bu aramayla eşleşen madde yok. Rehber yalnızca oyunda geçen maddeleri içerir.</p>
      ) : (
        <ul className="space-y-1.5">
          {results.map((a) => {
            const key = `${a.law}-${a.no}`;
            const isOpen = open === key || (!compact && results.length <= 3);
            return (
              <li key={key} className="rounded-lg border border-line bg-surface">
                <button
                  onClick={() => setOpen((v) => (v === key ? null : key))}
                  aria-expanded={isOpen}
                  className="flex w-full items-baseline gap-2 px-3 py-2 text-left text-sm"
                >
                  <span className="shrink-0 font-semibold text-accent">
                    {a.law} {a.no}
                  </span>
                  <span className="text-foreground">{a.title}</span>
                </button>
                {isOpen && (
                  <div className="px-3 pb-3 text-sm text-muted">
                    <p>{a.summary}</p>
                    <a
                      href={LAW_SOURCES[a.law].url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-block text-xs text-primary underline"
                    >
                      Tam metin: {LAW_SOURCES[a.law].name} (mevzuat.gov.tr) ↗
                    </a>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <p className="text-[11px] leading-snug text-subtle">
        Özetler kanun metni değildir (taslak, hukukçu teyidi bekliyor). Kesin hüküm için resmî metne bakın.
      </p>
    </section>
  );
}
