"use client";

import { useState } from "react";
import type { Trial } from "@/lib/cases/schema";
import type { PlayState } from "@/lib/trial/scenario";
import { buildReport, encodeReport, reportPath } from "@/lib/report";

/** Hüküm ekranında "Karneyi paylaş": kod/bağlantı üretir. Sunucuya hiçbir şey gönderilmez. */
export default function ShareReport({
  caseId,
  trial,
  state,
  whatIf,
}: {
  caseId: string;
  trial: Trial;
  state: PlayState;
  whatIf: Record<string, string>;
}) {
  const [name, setName] = useState("");
  const [copied, setCopied] = useState<"link" | "code" | null>(null);
  const report = buildReport(caseId, trial, state, { name, whatIf });
  const path = reportPath(report);
  const code = encodeReport(report);

  async function copy(text: string, kind: "link" | "code") {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(kind);
      setTimeout(() => setCopied(null), 2500);
    } catch {
      window.prompt("Kopyalayın:", text);
    }
  }

  return (
    <section className="rounded-xl border border-primary/30 bg-surface-muted p-4">
      <h2 className="text-lg font-semibold">📤 Karneyi paylaş</h2>
      <p className="mt-1 text-sm text-muted">
        Hocanıza göndermek için bağlantıyı kopyalayın. Karneniz bir sunucuya kaydedilmez; bütün bilgi bağlantının
        içindedir.
      </p>
      <label className="mt-3 block text-sm">
        <span className="text-body">Adınız ya da öğrenci numaranız (isteğe bağlı)</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={40}
          placeholder="ör. Ayşe Y. — 2041"
          className="mt-1 w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm text-body placeholder:text-subtle"
        />
      </label>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => copy(`${window.location.origin}${path}`, "link")}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-on-primary hover:bg-primary-hover"
        >
          {copied === "link" ? "✓ Bağlantı kopyalandı" : "🔗 Bağlantıyı kopyala"}
        </button>
        <button
          type="button"
          onClick={() => copy(code, "code")}
          className="rounded-lg border border-line-strong px-4 py-2 text-sm hover:bg-surface"
        >
          {copied === "code" ? "✓ Kod kopyalandı" : "Kodu kopyala"}
        </button>
        <a href={path} target="_blank" rel="noreferrer" className="rounded-lg border border-line-strong px-4 py-2 text-sm hover:bg-surface">
          Karneyi aç / PDF olarak kaydet ↗
        </a>
      </div>
    </section>
  );
}
