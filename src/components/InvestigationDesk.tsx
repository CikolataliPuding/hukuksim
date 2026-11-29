"use client";

import { useState } from "react";
import Link from "next/link";
import type { PublicCase } from "@/lib/cases/repository";
import { ROLE_LABELS } from "@/lib/trial/phases";
import EvidenceTagBadges, { TAG_STYLE, tagBorder } from "@/components/EvidenceTagBadges";
import { TermText } from "@/components/Terms";
import FeedbackLink from "@/components/FeedbackLink";
import { defaultLook, PortraitSvg } from "@/components/Portrait";
import {
  useEvidenceTags,
  useNotes,
  type EvidenceDirection,
  type EvidenceTag,
} from "@/lib/progress-client";

const EVIDENCE_ICON: Record<string, string> = {
  tutanak: "📄",
  rapor: "🩺",
  kamera: "🎥",
  ifade: "🗣",
  belge: "📑",
  diger: "📎",
};

const ROLE_LABEL = { sanik: "Sanık", tanik: "Tanık", katilan: "Katılan", bilirkisi: "Bilirkişi" } as const;
const ROLE_STYLE = {
  sanik: "ring-primary",
  katilan: "ring-accent",
  tanik: "ring-line-strong",
  bilirkisi: "ring-info",
} as const;

type Tab = "olay" | "zaman" | "deliller" | "kisiler" | "notlar";
type Filter = "tumu" | "onemli" | EvidenceDirection;

export default function InvestigationDesk({ c }: { c: PublicCase }) {
  const hasTimeline = c.timeline.length > 0;
  const [tab, setTab] = useState<Tab>("olay");
  const [full, setFull] = useState(!c.summary);
  const [filter, setFilter] = useState<Filter>("tumu");
  const [openEvent, setOpenEvent] = useState<number | null>(null);
  const [highlight, setHighlight] = useState<string | null>(null);
  const [tags, toggleTag] = useEvidenceTags(c.id);
  const [notes, setNotes] = useNotes(c.id);

  const tabs: { id: Tab; label: string; mobileOnly?: boolean }[] = [
    { id: "olay", label: "Olay" },
    ...(hasTimeline ? [{ id: "zaman" as Tab, label: "Zaman çizelgesi" }] : []),
    { id: "deliller", label: `Deliller (${c.evidence.length})` },
    { id: "kisiler", label: "Kişiler" },
    { id: "notlar", label: "Notlarım", mobileOnly: true },
  ];

  const tagged = (id: string): EvidenceTag => tags[id] ?? {};
  const visibleEvidence = c.evidence.filter((e) => {
    const t = tagged(e.id);
    return filter === "tumu" ? true : filter === "onemli" ? t.onemli : t.yon === filter;
  });

  function goToEvidence(id: string) {
    setFilter("tumu");
    setTab("deliller");
    setHighlight(id);
    requestAnimationFrame(() =>
      document.getElementById(`delil-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }),
    );
  }

  const notesBox = (
    <section>
      <h2 className="text-sm font-semibold uppercase tracking-wide text-subtle">📝 Notlarım</h2>
      <textarea
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        rows={12}
        placeholder="Kast, tahrik, hangi delil neyi gösteriyor… Notlarınız duruşmada da açık kalır (tarayıcınızda saklanır)."
        className="mt-2 w-full rounded-lg border border-line bg-surface p-3 text-sm text-body placeholder:text-subtle"
      />
    </section>
  );

  return (
    <div className="space-y-5">
      {/* Dosya kapağı */}
      <header className="relative overflow-hidden rounded-2xl border border-line-strong bg-surface p-5 shadow-sm">
        <span aria-hidden className="absolute inset-y-0 left-0 w-1.5 bg-accent" />
        <p className="text-xs uppercase tracking-[0.2em] text-subtle">Soruşturma dosyası · Seviye {c.level}</p>
        <h1 className="mt-1 text-3xl font-semibold">{c.title}</h1>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {c.tags.map((t) => (
            <li key={t} className="rounded bg-surface-muted px-2 py-0.5 text-xs text-muted">
              {t}
            </li>
          ))}
        </ul>
        {!c.verified && (
          <p className="mt-3 rounded-lg bg-warn-bg px-3 py-2 text-sm text-warn">
            Bu vaka taslaktır; hukuki içerik henüz bir hukukçu tarafından onaylanmadı.
          </p>
        )}
      </header>

      <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-4">
          {/* Sekmeler */}
          <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-line [scrollbar-width:none]">
            {tabs.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`shrink-0 border-b-2 px-3 py-2 text-sm ${t.mobileOnly ? "lg:hidden" : ""} ${
                  tab === t.id ? "border-accent font-semibold text-foreground" : "border-transparent text-muted hover:text-foreground"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === "olay" && (
            <section className="rounded-xl border border-line bg-surface p-5">
              {c.summary && (
                <div className="mb-3 flex gap-2 text-xs">
                  {(["Özet", "Tam metin"] as const).map((l, i) => (
                    <button
                      key={l}
                      onClick={() => setFull(i === 1)}
                      aria-pressed={full === (i === 1)}
                      className={`rounded-full px-3 py-1 ${
                        full === (i === 1) ? "bg-primary text-on-primary" : "bg-surface-muted text-muted"
                      }`}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              )}
              <p className="font-serif text-[17px] leading-relaxed text-body">
                <TermText text={full || !c.summary ? c.narrative : c.summary} />
              </p>
              {c.whatIf.length > 0 && (
                <aside className="mt-5 rounded-xl border border-info/30 border-l-4 border-l-info bg-info-bg p-4 text-sm">
                  <p className="font-semibold text-info">🔀 Ya şöyle olsaydı?</p>
                  <p className="mt-1 text-body">
                    Duruşmanın sonunda bu davada tek bir olguyu değiştirip sonucun nasıl değişeceğini soracağız:
                  </p>
                  <ul className="mt-2 list-disc space-y-0.5 pl-5 text-body">
                    {c.whatIf.map((v) => (
                      <li key={v.id}>{v.change}</li>
                    ))}
                  </ul>
                </aside>
              )}
            </section>
          )}

          {tab === "zaman" && (
            <section className="rounded-xl border border-line bg-surface p-5">
              <p className="mb-4 text-sm text-muted">
                Olayları sırasıyla inceleyin; bir olaya dokununca ayrıntısı ve ilgili deliller açılır. Olaylar
                arasındaki süreler (ör. haksız fiil ile tepki arası) çoğu zaman hukuki sonucu belirler.
              </p>
              <ol className="relative ml-2 border-l-2 border-line-strong">
                {c.timeline.map((ev, i) => (
                  <li key={i} className="relative pb-4 pl-5 last:pb-0">
                    <span
                      aria-hidden
                      className={`absolute -left-[9px] top-1.5 h-4 w-4 rounded-full border-2 ${
                        openEvent === i ? "border-accent bg-accent" : "border-line-strong bg-surface"
                      }`}
                    />
                    <button
                      onClick={() => setOpenEvent((v) => (v === i ? null : i))}
                      aria-expanded={openEvent === i}
                      className="w-full text-left"
                    >
                      <span className="font-mono text-xs text-accent">{ev.time}</span>
                      <span className="block font-medium text-foreground">{ev.title}</span>
                    </button>
                    {openEvent === i && (
                      <div className="mt-1 text-sm text-body">
                        {ev.detail && <p>{ev.detail}</p>}
                        {ev.evidence && ev.evidence.length > 0 && (
                          <p className="mt-2 flex flex-wrap gap-1.5">
                            {ev.evidence.map((id) => (
                              <button
                                key={id}
                                onClick={() => goToEvidence(id)}
                                className="rounded border border-accent/50 px-2 py-0.5 text-xs text-accent hover:bg-surface-muted"
                              >
                                {id} → delile git
                              </button>
                            ))}
                          </p>
                        )}
                      </div>
                    )}
                  </li>
                ))}
              </ol>
            </section>
          )}

          {tab === "deliller" && (
            <section className="space-y-3">
              <div className="flex flex-wrap gap-1.5 text-xs" aria-label="Delil filtresi">
                {(
                  [
                    ["tumu", "Tümü"],
                    ["onemli", "★ Önemli"],
                    ["lehe", "Sanık lehine"],
                    ["aleyhe", "Sanık aleyhine"],
                  ] as [Filter, string][]
                ).map(([f, l]) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    aria-pressed={filter === f}
                    className={`rounded-full px-3 py-1 ${filter === f ? "bg-primary text-on-primary" : "bg-surface-muted text-muted"}`}
                  >
                    {l}
                    {f !== "tumu" && (
                      <span className="ml-1 font-semibold">
                        ({c.evidence.filter((e) => (f === "onemli" ? tagged(e.id).onemli : tagged(e.id).yon === f)).length})
                      </span>
                    )}
                  </button>
                ))}
              </div>
              {visibleEvidence.length === 0 && (
                <p className="text-sm text-subtle">Bu etiketle işaretlenmiş delil yok.</p>
              )}
              <ul className="grid gap-3 sm:grid-cols-2">
                {visibleEvidence.map((e) => {
                  const t = tagged(e.id);
                  return (
                    <li
                      key={e.id}
                      id={`delil-${e.id}`}
                      className={`flex flex-col rounded-xl border bg-surface p-4 shadow-sm ${tagBorder(t)} ${
                        highlight === e.id ? "border-accent ring-2 ring-accent/30" : "border-line"
                      }`}
                    >
                      <p className="text-xs uppercase text-subtle">
                        <span aria-hidden>{EVIDENCE_ICON[e.type] ?? "📎"}</span>{" "}
                        <span className="font-semibold text-accent">{e.id}</span> · {e.type}
                      </p>
                      <div className="mt-1">
                        <EvidenceTagBadges tag={t} />
                      </div>
                      <p className="mt-1 font-medium">{e.title}</p>
                      <p className="mt-1 text-sm text-muted">{e.content}</p>
                      <div className="mt-auto pt-3">
                        <p className="mb-1.5 text-[11px] uppercase tracking-wide text-subtle">Etiketle</p>
                        <div className="grid grid-cols-3 gap-1.5 text-xs">
                          <TagButton kind="onemli" active={!!t.onemli} onClick={() => toggleTag(e.id, "onemli")} />
                          <TagButton kind="lehe" active={t.yon === "lehe"} onClick={() => toggleTag(e.id, "lehe")} />
                          <TagButton kind="aleyhe" active={t.yon === "aleyhe"} onClick={() => toggleTag(e.id, "aleyhe")} />
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {tab === "kisiler" && (
            <ul className="grid gap-3 sm:grid-cols-2">
              {c.characters.map((p) => (
                <li key={p.id} className="flex gap-3 rounded-xl border border-line bg-surface p-4 shadow-sm">
                  <PortraitSvg
                    look={p.look ?? defaultLook(p.id)}
                    title={p.name}
                    className={`h-14 w-14 shrink-0 rounded-full ring-2 ${ROLE_STYLE[p.role]}`}
                  />
                  <div>
                    <p className="font-medium">{p.name}</p>
                    <p className="text-xs uppercase tracking-wide text-accent">{ROLE_LABEL[p.role]}</p>
                    {p.intro && <p className="mt-1 text-sm text-muted">{p.intro}.</p>}
                  </div>
                </li>
              ))}
            </ul>
          )}

          {tab === "notlar" && <div className="lg:hidden">{notesBox}</div>}

          <FeedbackLink vaka={c.id} yer={`vaka · ${tab}`} label="⚑ Vaka dosyasında hata mı var? Bildir" />

          {/* Duruşmaya çık */}
          <section className="rounded-2xl border border-line-strong bg-surface-muted p-4">
            <p className="font-serif text-lg font-semibold">Hazır mısınız?</p>
            <p className="text-sm text-muted">Notlarınız ve delil etiketleriniz duruşma salonunda da açık kalır.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {c.roles.map((r) => (
                <Link
                  key={r}
                  href={`/durusma/${c.id}/${r}`}
                  className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-on-primary hover:bg-primary-hover"
                >
                  {r === "savci" ? "⚖️" : "🛡️"} Duruşma — {ROLE_LABELS[r]} ol
                </Link>
              ))}
              {c.hasWizard && (
                <Link
                  href={`/nitelendirme/${c.id}`}
                  className="rounded-lg border border-primary bg-surface px-4 py-2 text-sm font-medium text-primary hover:bg-surface-muted"
                >
                  🧭 Nitelendirme sihirbazı
                </Link>
              )}
              {c.hasSentencing && (
                <Link
                  href={`/hesaplama/${c.id}`}
                  className="rounded-lg border border-line-strong bg-surface px-4 py-2 text-sm hover:bg-surface-muted"
                >
                  🧮 Ceza şeridi
                </Link>
              )}
            </div>
            <p className="mt-3 text-xs text-subtle">
              Deneysel: yapay zekâyla serbest duruşma (anahtar yoksa örnek cevaplarla çalışır) —{" "}
              <Link href={`/serbest/${c.id}/savci`} className="underline hover:text-foreground">
                savcı
              </Link>{" "}
              ·{" "}
              <Link href={`/serbest/${c.id}/mudafi`} className="underline hover:text-foreground">
                müdafi
              </Link>
            </p>
          </section>
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-4 rounded-2xl border border-line bg-surface-muted p-3">{notesBox}</div>
        </aside>
      </div>
    </div>
  );
}

function TagButton({
  kind,
  active,
  onClick,
}: {
  kind: keyof typeof TAG_STYLE;
  active: boolean;
  onClick: () => void;
}) {
  const st = TAG_STYLE[kind];
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`flex min-h-10 items-center justify-center gap-1 rounded-lg border px-2 py-1.5 font-medium transition ${
        active ? st.cls + " shadow-sm" : "border-line-strong bg-surface text-muted hover:border-accent"
      }`}
    >
      <span aria-hidden>{active ? "✓" : st.icon}</span>
      {kind === "onemli" ? "Önemli" : kind === "lehe" ? "Lehe" : "Aleyhe"}
    </button>
  );
}
