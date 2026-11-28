import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import type { SentencingStep } from "@/lib/cases/schema";
import { loadCaseDir } from "@/lib/cases/load";
import {
  applyFraction,
  calculate,
  checkStudent,
  formatDuration,
  toDays,
  validateOrder,
} from "./engine";

const step = (
  kind: SentencingStep["kind"],
  direction: "artir" | "indir",
  fraction: [number, number],
): SentencingStep => ({ kind, direction, fraction, article: "-", rationale: "-" });

describe("süre dönüşümleri", () => {
  it("yıl/ay/gün ↔ gün", () => {
    expect(toDays({ years: 2, months: 3, days: 0 })).toBe(810);
    expect(formatDuration(810)).toBe("2 yıl 3 ay");
    expect(formatDuration(0)).toBe("0 gün");
  });
});

describe("applyFraction", () => {
  it("yarı oranında artırım", () => {
    expect(applyFraction(toDays({ years: 2, months: 0, days: 0 }), "artir", [1, 2])).toBe(
      toDays({ years: 3, months: 0, days: 0 }),
    );
  });
  it("dörtte bir indirim", () => {
    expect(applyFraction(toDays({ years: 3, months: 0, days: 0 }), "indir", [1, 4])).toBe(
      toDays({ years: 2, months: 3, days: 0 }),
    );
  });
  it("gün kesirleri atılır", () => {
    expect(applyFraction(10, "indir", [1, 3])).toBe(6);
  });
});

describe("validateOrder", () => {
  it("doğru sıra hatasız", () => {
    expect(
      validateOrder([step("nitelikli_artirim", "artir", [1, 2]), step("takdiri_indirim", "indir", [1, 6])]),
    ).toEqual([]);
  });
  it("takdiri indirim önce uygulanırsa hata", () => {
    const errors = validateOrder([
      step("takdiri_indirim", "indir", [1, 6]),
      step("haksiz_tahrik", "indir", [1, 4]),
    ]);
    expect(errors).toHaveLength(1);
    expect(errors[0].index).toBe(1);
  });
});

describe("checkStudent", () => {
  const expected = {
    baseDays: 360,
    steps: [step("haksiz_tahrik", "indir", [1, 4]), step("takdiri_indirim", "indir", [1, 6])],
  };
  it("aynı hesap doğru", () => {
    expect(checkStudent(expected, expected).correct).toBe(true);
  });
  it("yanlış sıra yakalanır", () => {
    const r = checkStudent(expected, { baseDays: 360, steps: [...expected.steps].reverse() });
    expect(r.correct).toBe(false);
    expect(r.firstMistakeIndex).toBe(1); // sırası bozulan adım
  });
  it("yanlış oran yakalanır (2/8 = 1/4 kabul edilir)", () => {
    const ok = checkStudent(expected, {
      baseDays: 360,
      steps: [step("haksiz_tahrik", "indir", [2, 8]), step("takdiri_indirim", "indir", [1, 6])],
    });
    expect(ok.correct).toBe(true);
    const bad = checkStudent(expected, {
      baseDays: 360,
      steps: [step("haksiz_tahrik", "indir", [1, 2]), step("takdiri_indirim", "indir", [1, 6])],
    });
    expect(bad.correct).toBe(false);
  });
});

describe("vaka dosyaları", () => {
  const dir = path.join(process.cwd(), "data", "cases");
  const dirs = fs.readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory());
  it("en az bir vaka klasörü var", () => expect(dirs.length).toBeGreaterThan(0));
  for (const d of dirs) {
    it(`${d.name} şemaya uygun ve hesap sırası doğru`, () => {
      const c = loadCaseDir(path.join(dir, d.name));
      if (c.sentencing)
        expect(calculate(c.sentencing.baseDays, c.sentencing.steps).orderErrors).toEqual([]);
      const ids = new Set(c.evidence.map((e) => e.id));
      expect(ids.size).toBe(c.evidence.length);
      // Zaman çizelgesindeki delil atıfları dosyada olmalı
      for (const ev of c.timeline ?? [])
        for (const e of ev.evidence ?? []) expect(ids.has(e), `${d.name}: ${ev.title} → ${e}`).toBe(true);
    });
  }
});
