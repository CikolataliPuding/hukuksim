import { describe, expect, it } from "vitest";
import path from "node:path";
import type { SentencingStep } from "@/lib/cases/schema";
import { SentencingSchema } from "@/lib/cases/schema";
import { loadCasesFrom } from "@/lib/cases/load";
import {
  calculatePenalty,
  caseCounts,
  DAYS_PER_YEAR,
  describeCounts,
  formatPenalty,
  isWorkshopCase,
  MAX_TEMPORARY_DAYS,
} from "./engine";

const Y = DAYS_PER_YEAR;
const step = (kind: SentencingStep["kind"], article: string, extra: Partial<SentencingStep> = {}): SentencingStep => ({
  kind,
  article,
  direction: "indir",
  rationale: "test",
  ...extra,
});

describe("müebbet dönüşümleri (TASLAK — kanun metninden teyit edilecek)", () => {
  it("ağırlaştırılmış müebbet + haksız tahrik → seçilen süre (18–24 yıl), sonra 62 ile 1/6 indirim", () => {
    const r = calculatePenalty({
      base: "agirlastirilmis_muebbet",
      steps: [step("haksiz_tahrik", "29", { chosenDays: 18 * Y }), step("takdiri_indirim", "62/1", { fraction: [1, 6] })],
    });
    expect(r.errors).toEqual([]);
    expect(r.trace[0].rangeYears).toEqual([18, 24]);
    expect(r.final).toEqual({ kind: "sureli", days: 15 * Y });
    expect(formatPenalty(r.final)).toBe("15 yıl");
  });

  it("müebbet + 62 → 25 yıl; ağırlaştırılmış müebbet + 62 → müebbet", () => {
    expect(calculatePenalty({ base: "muebbet", steps: [step("takdiri_indirim", "62/1")] }).final).toEqual({ kind: "sureli", days: 25 * Y });
    expect(calculatePenalty({ base: "agirlastirilmis_muebbet", steps: [step("takdiri_indirim", "62")] }).final).toEqual({ kind: "muebbet" });
  });

  it("teşebbüs, yardım etme ve yaş küçüklüğünde aralıklar maddeye göre seçilir", () => {
    const t = calculatePenalty({ base: "muebbet", steps: [step("tesebbus", "35/2", { chosenDays: 12 * Y })] });
    expect(t.trace[0].rangeYears).toEqual([9, 15]);
    const y2 = calculatePenalty({ base: "muebbet", steps: [step("yas_kucuklugu", "31/2", { chosenDays: 10 * Y })] });
    expect(y2.trace[0].rangeYears).toEqual([9, 11]);
    const y3 = calculatePenalty({ base: "muebbet", steps: [step("yas_kucuklugu", "31/3", { chosenDays: 13 * Y })] });
    expect(y3.trace[0].rangeYears).toEqual([12, 15]);
    const yardim = calculatePenalty({ base: "agirlastirilmis_muebbet", steps: [step("istirak", "39/1", { chosenDays: 16 * Y })] });
    expect(yardim.trace[0].rangeYears).toEqual([15, 20]);
  });

  it("aralık dışı ya da seçilmemiş süre hata verir", () => {
    expect(calculatePenalty({ base: "muebbet", steps: [step("haksiz_tahrik", "29", { chosenDays: 20 * Y })] }).errors[0].message).toMatch(/aralığının dışında/);
    expect(calculatePenalty({ base: "muebbet", steps: [step("haksiz_tahrik", "29")] }).errors[0].message).toMatch(/seçilmeli/);
  });

  it("müebbette kesirli artırım yapılamaz", () => {
    const r = calculatePenalty({ base: "muebbet", steps: [step("nitelikli_artirim", "86/3-e", { direction: "artir", fraction: [1, 2] })] });
    expect(r.errors[0].message).toMatch(/kesirli artırım\/indirim yapılmaz/);
    expect(r.final).toEqual({ kind: "muebbet" });
  });

  it("süreli cezada eski kesirli hesap aynen çalışır; 30 yıl üst sınırı (61/7) uygulanır", () => {
    const r = calculatePenalty({ base: "sureli", baseDays: 360, steps: [step("haksiz_tahrik", "29", { fraction: [1, 4] })] });
    expect(r.final).toEqual({ kind: "sureli", days: 270 });
    const big = calculatePenalty({ base: "sureli", baseDays: 25 * Y, steps: [step("zincirleme", "43", { direction: "artir", fraction: [1, 2] })] });
    expect(big.capped).toBe(true);
    expect(big.final).toEqual({ kind: "sureli", days: MAX_TEMPORARY_DAYS });
  });
});

describe("çoklu suç (gerçek içtima)", () => {
  it("her suç ayrı hesaplanır ve ayrı satır olarak özetlenir", () => {
    const counts = [
      SentencingSchema.parse({ label: "Hırsızlık", baseDays: 360, baseRationale: "-", steps: [] }),
      SentencingSchema.parse({ label: "Kasten yaralama", baseDays: 360, baseRationale: "-", steps: [step("haksiz_tahrik", "29", { fraction: [1, 4] })] }),
    ];
    const d = describeCounts(caseCounts({ sentencingCounts: counts }));
    expect(d.map((x) => [x.label, x.text])).toEqual([
      ["Hırsızlık", "1 yıl"],
      ["Kasten yaralama", "9 ay"],
    ]);
    expect(isWorkshopCase({ sentencingCounts: counts })).toBe(false);
  });

  it("şema: süreli temel cezada baseDays zorunlu; müebbette gerekmez", () => {
    expect(SentencingSchema.safeParse({ baseRationale: "-", steps: [] }).success).toBe(false);
    expect(SentencingSchema.safeParse({ base: "muebbet", baseRationale: "-", steps: [] }).success).toBe(true);
  });
});

describe("vaka verileri", () => {
  const cases = loadCasesFrom(path.join(process.cwd(), "data", "cases"));
  it.each(cases.filter((c) => caseCounts(c).length > 0).map((c) => [c.id, c] as const))("%s: ceza hesabı hatasız ve m.61 sırasında", (_, c) => {
    for (const s of caseCounts(c)) {
      const r = calculatePenalty(s);
      expect(r.errors).toEqual([]);
      expect(r.orderErrors).toEqual([]);
    }
    expect(c.sentencing && c.sentencingCounts).toBeFalsy();
  });
});
