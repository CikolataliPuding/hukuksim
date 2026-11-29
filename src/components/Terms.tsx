"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { LAW_SOURCES } from "@/lib/law/articles";
import { articleByRef, refKey, splitTerms, termsForArticle, uniqueRefs, type TermRef } from "@/lib/law/terms";

/* Terim ve madde açıklamaları: metindeki terime ya da altındaki çipe dokununca alttan açılan kısa kart. */

const TermCtx = createContext<((r: TermRef) => void) | null>(null);

export function TermProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<TermRef | null>(null);
  const show = useCallback((r: TermRef) => setOpen(r), []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <TermCtx.Provider value={show}>
      {children}
      {open && <TermSheet r={open} onClose={() => setOpen(null)} onOpen={setOpen} />}
    </TermCtx.Provider>
  );
}

const refLabel = (r: TermRef) => (r.kind === "term" ? r.term.label : `${r.law} ${r.no}`);

function TermSheet({ r, onClose, onOpen }: { r: TermRef; onClose: () => void; onOpen: (r: TermRef) => void }) {
  const articles =
    r.kind === "term"
      ? (r.term.articles ?? []).map(articleByRef).filter((a) => !!a)
      : r.entry
        ? [r.entry]
        : [];
  const related = r.kind === "article" ? termsForArticle(r.law, r.no) : [];
  const law = r.kind === "article" ? r.law : articles[0]?.law;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={refLabel(r)}>
      <button aria-label="Kapat" className="absolute inset-0 bg-black/30" onClick={onClose} />
      <div className="relative m-2 max-h-[75vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-line-strong bg-surface p-4 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <p className="font-serif text-lg font-semibold text-foreground">
            {r.kind === "term" ? r.term.label : `${r.law} ${r.no}${r.entry ? ` · ${r.entry.title}` : ""}`}
          </p>
          <button onClick={onClose} className="rounded px-2 text-lg text-muted hover:text-foreground" aria-label="Kapat">
            ×
          </button>
        </div>
        {r.kind === "term" && <p className="mt-2 text-sm leading-relaxed text-body">{r.term.short}</p>}
        {r.kind === "article" && !r.entry && (
          <p className="mt-2 text-sm text-muted">Bu madde rehberde henüz yok; tam metin için resmî kaynağa bakın.</p>
        )}
        {articles.length > 0 && (
          <ul className="mt-3 space-y-2">
            {articles.map((a) => (
              <li key={`${a.law}-${a.no}`} className="rounded-lg border border-line bg-surface-muted p-2.5 text-sm">
                {r.kind === "term" && (
                  <p className="font-semibold text-accent">
                    {a.law} {a.no} · <span className="text-foreground">{a.title}</span>
                  </p>
                )}
                <p className={`${r.kind === "term" ? "mt-1" : ""} leading-relaxed text-body`}>{a.summary}</p>
              </li>
            ))}
          </ul>
        )}
        {related.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            <span className="text-xs text-subtle">İlgili terimler:</span>
            {related.map((t) => (
              <button
                key={t.id}
                onClick={() => onOpen({ kind: "term", term: t })}
                className="rounded-full border border-line-strong px-2 py-0.5 text-xs text-primary hover:border-primary"
              >
                {t.label}
              </button>
            ))}
          </div>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          <Link href="/kanun" onClick={onClose} className="text-primary underline">
            Madde rehberi
          </Link>
          {law && (
            <a href={LAW_SOURCES[law].url} target="_blank" rel="noreferrer" className="text-primary underline">
              {LAW_SOURCES[law].name} (mevzuat.gov.tr) ↗
            </a>
          )}
        </div>
        <p className="mt-2 text-[11px] text-subtle">Kısa açıklamadır, kanun metni değildir; hukukçu teyidi bekliyor.</p>
      </div>
    </div>
  );
}

const MARK = "underline decoration-dotted decoration-primary/60 underline-offset-[3px]";

/**
 * Metindeki terimleri ve madde atıflarını işaretler.
 * `interactive`: true → odaklanabilir düğme; "nested" → tıklanabilir ama odaklanmayan işaret (seçenek kartı gibi
 * zaten tıklanabilir bir öğenin içinde iç içe etkileşimli öğe olmasın diye); false → yalnızca altı çizili.
 */
export function TermText({ text, interactive = true }: { text: string; interactive?: boolean | "nested" }) {
  const show = useContext(TermCtx);
  const parts = useMemo(() => splitTerms(text), [text]);
  if (!show) return <>{text}</>;
  return (
    <>
      {parts.map((p, i) =>
        typeof p === "string" ? (
          p
        ) : interactive === "nested" ? (
          <span
            key={i}
            onClick={(e) => {
              e.stopPropagation();
              show(p.ref);
            }}
            className={`${MARK} cursor-help hover:text-primary`}
          >
            {p.text}
          </span>
        ) : interactive ? (
          <button
            key={i}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              show(p.ref);
            }}
            className={`${MARK} hover:text-primary`}
          >
            {p.text}
          </button>
        ) : (
          <span key={i} className={MARK}>
            {p.text}
          </span>
        ),
      )}
    </>
  );
}

/** Verilen metinlerdeki terimlerin dokunulabilir çipleri (seçenek kartları gibi düğme içindeki metinler için). */
export function TermChips({ texts, className = "" }: { texts: string[]; className?: string }) {
  const show = useContext(TermCtx);
  const refs = useMemo(() => uniqueRefs(texts), [texts]);
  if (!show || refs.length === 0) return null;
  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`}>
      <span className="text-xs text-subtle">📖 Terimler:</span>
      {refs.map((r) => (
        <button
          key={refKey(r)}
          type="button"
          onClick={() => show(r)}
          className="rounded-full border border-line-strong bg-surface px-2 py-0.5 text-xs text-primary hover:border-primary"
        >
          {refLabel(r)}
        </button>
      ))}
    </div>
  );
}
