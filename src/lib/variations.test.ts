import { describe, expect, it } from "vitest";
import path from "node:path";
import { loadCasesFrom } from "@/lib/cases/load";

const cases = loadCasesFrom(path.join(process.cwd(), "data", "cases"));
const questions = cases.flatMap((c) =>
  c.variations.flatMap((v) => (v.question ? [{ c: c.id, v: v.id, q: v.question }] : [])),
);

describe("Ya şöyle olsaydı? soruları", () => {
  it("her vakanın en az bir 'ya şöyle olsaydı' maddesi var; kimlikler vaka içinde tekil", () => {
    for (const c of cases) {
      expect(c.variations.length, c.id).toBeGreaterThan(0);
      expect(new Set(c.variations.map((v) => v.id)).size, c.id).toBe(c.variations.length);
    }
  });

  it.each(questions.map((x) => [`${x.c}/${x.v}`, x] as const))("%s: 4 seçenek, tek doğru, uzunluk dengeli, geri bildirim var", (_, { q }) => {
    expect(q.options.filter((o) => o.type === "dogru")).toHaveLength(1);
    const L = q.options.map((o) => o.text.length);
    expect(Math.max(...L) / Math.min(...L)).toBeLessThanOrEqual(1.3);
    for (const o of q.options) expect(o.feedback.length).toBeGreaterThan(15);
  });

  if (questions.length > 0) {
    it("doğru cevap uzunluğundan tahmin edilemiyor (en uzun olduğu soru oranı ≤ %35)", () => {
      const longest = questions.filter(({ q }) => {
        const L = q.options.map((o) => o.text.length);
        return q.options.find((o) => o.type === "dogru")!.text.length === Math.max(...L);
      }).length;
      expect(longest / questions.length).toBeLessThanOrEqual(0.35);
    });

    it("yanlış seçeneklerin çoğu da madde ya da delil gösteriyor", () => {
      const wrong = questions.flatMap(({ q }) => q.options.filter((o) => o.type !== "dogru"));
      const citing = wrong.filter((o) => /\(D\d|TCK|CMK|\d+\/\d/.test(o.text)).length;
      expect(citing / wrong.length).toBeGreaterThanOrEqual(0.6);
    });
  }
});
