"use client";

import { useState } from "react";
import type { Variation } from "@/lib/cases/schema";
import { orderOptions } from "@/lib/trial/scenario";
import { TermText } from "@/components/Terms";

const LABEL = { dogru: "Güçlü cevap", kismen: "Kısmen doğru", tuzak: "Tuzak", usule_aykiri: "Dosyayla çelişiyor" } as const;
const COLOR = { dogru: "text-success", kismen: "text-warn", tuzak: "text-danger", usule_aykiri: "text-danger" } as const;

/** Hüküm ekranında "Ya şöyle olsaydı?" bonus soruları (puana sayılmaz). */
export default function WhatIf({ caseId, variations }: { caseId: string; variations: Variation[] }) {
  const qs = variations.filter((v) => v.question);
  const [picked, setPicked] = useState<Record<string, string>>({});
  if (qs.length === 0) return null;
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold">🔀 Ya şöyle olsaydı?</h2>
      <p className="text-sm text-muted">Tek bir olguyu değiştirelim: sonuç nasıl değişirdi? Bu sorular puana sayılmaz.</p>
      {qs.map((v) => {
        const q = v.question!;
        const chosen = picked[v.id];
        return (
          <div key={v.id} className="rounded-xl border border-line bg-surface-muted p-4">
            <p className="font-serif text-lg font-semibold text-foreground">“{v.change}”</p>
            <p className="mt-1 text-sm text-body">
              <TermText text={q.prompt} />
            </p>
            <div role="radiogroup" aria-label={q.prompt} className="mt-3 space-y-2">
              {orderOptions(q.options, `${caseId}/${v.id}`).map((o) => {
                const isChosen = chosen === o.id;
                const reveal = chosen !== undefined;
                return (
                  <div key={o.id}>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={isChosen}
                      disabled={reveal}
                      onClick={() => setPicked((p) => ({ ...p, [v.id]: o.id }))}
                      className={`w-full rounded-lg border bg-surface p-3 text-left text-sm text-body shadow-sm transition disabled:cursor-default ${
                        isChosen
                          ? "border-primary ring-2 ring-primary/30"
                          : reveal && o.type === "dogru"
                            ? "border-success"
                            : "border-line-strong enabled:hover:border-primary"
                      }`}
                    >
                      {o.text}
                    </button>
                    {reveal && (isChosen || o.type === "dogru") && (
                      <p className="mt-1 px-1 text-sm">
                        <span className={`font-semibold ${COLOR[o.type]}`}>{LABEL[o.type]}: </span>
                        <span className="text-body">
                          <TermText text={o.feedback} />
                        </span>
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
            {chosen && (
              <p className="mt-3 border-t border-line pt-2 text-sm text-muted">
                <span className="font-semibold text-foreground">Kısaca: </span>
                <TermText text={v.expectedEffect} />
              </p>
            )}
          </div>
        );
      })}
      <p className="text-xs text-subtle">Taslak sorular; hukukçu teyidi bekliyor.</p>
    </section>
  );
}
