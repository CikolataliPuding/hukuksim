import { describe, expect, it } from "vitest";
import path from "node:path";
import { loadCasesFrom } from "@/lib/cases/load";
import { articleByRef, findTerms, splitTerms, TERMS, uniqueRefs } from "./terms";

describe("terim sözlüğü", () => {
  it("terimleri Türkçe ekleriyle ve büyük harfle bulur", () => {
    const m = findTerms("Haksız tahrikin oranı ve takdiri indirimi tartışıldı; beraatini istedi.");
    expect(m.map((x) => (x.ref.kind === "term" ? x.ref.term.id : x.ref.no))).toEqual([
      "haksiz-tahrik",
      "takdiri-indirim",
      "beraat",
    ]);
    expect(m[0].end).toBe("Haksız tahrikin".length);
  });

  it("uzun terim önce gelir, kelime ortası eşleşmez", () => {
    const m = findTerms("Olası kast ve kasten yaralama; yaraları bozulmadı.");
    expect(m.map((x) => (x.ref.kind === "term" ? x.ref.term.id : ""))).toEqual(["olasi-kast", "kast"]);
  });

  it("madde atıflarını fıkra ve bendiyle bulur", () => {
    const m = findTerms("TCK 86/3-e, (TCK 29, D3) ve CMK 147 uyarınca");
    expect(m.map((x) => (x.ref.kind === "article" ? x.ref.raw : ""))).toEqual(["TCK 86/3-e", "TCK 29", "CMK 147"]);
  });

  it("splitTerms metni kaybetmeden böler", () => {
    const t = "Sanık susma hakkını kullandı (CMK 147); bu ikrar değildir.";
    const parts = splitTerms(t);
    expect(parts.map((p) => (typeof p === "string" ? p : p.text)).join("")).toBe(t);
  });

  it("her terimin açıklaması var ve bağlandığı maddeler rehberde", () => {
    const ids = new Set<string>();
    for (const t of TERMS) {
      expect(ids.has(t.id), t.id).toBe(false);
      ids.add(t.id);
      expect(t.short.length, t.id).toBeGreaterThan(40);
      for (const a of t.articles ?? []) expect(articleByRef(a), `${t.id}: ${a}`).toBeDefined();
    }
  });

  it("vakalarda geçen her TCK/CMK maddesi madde rehberinde", () => {
    const cases = loadCasesFrom(path.join(process.cwd(), "data", "cases"));
    const texts = JSON.stringify(cases).match(/"(?:[^"\\]|\\.)*"/g) ?? [];
    const missing = new Set<string>();
    for (const r of uniqueRefs(texts)) if (r.kind === "article" && !r.entry) missing.add(`${r.law} ${r.no}`);
    expect([...missing]).toEqual([]);
  });
});
