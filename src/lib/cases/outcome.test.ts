import { describe, expect, it } from "vitest";
import path from "node:path";
import { loadCasesFrom } from "@/lib/cases/load";
import { demeanorNote, formatArticleRef, noSentenceReason, verdictSummary } from "./outcome";
import { caseCounts } from "@/lib/sentencing/engine";
import { criterionBreakdown } from "@/lib/trial/scenario";

const cases = loadCasesFrom(path.join(process.cwd(), "data", "cases"));

describe("hüküm metinleri", () => {
  it("madde atıfları: çıplak numaraya TCK eklenir, CMK ve serbest metin korunur", () => {
    expect(formatArticleRef("81/1")).toBe("TCK 81/1");
    expect(formatArticleRef("CMK 223/2")).toBe("CMK 223/2");
    expect(formatArticleRef("TCK 86/2")).toBe("TCK 86/2");
    expect(formatArticleRef("El koyma (CMK)")).toBe("El koyma (CMK)");
  });

  it("beraat ve düşmede ceza ve takdiri indirimden mahkûmiyet gibi söz edilmez", () => {
    expect(noSentenceReason("beraat")).toMatch(/beraat/);
    expect(noSentenceReason("mahkumiyet")).toMatch(/mahkûmiyet/);
    expect(demeanorNote("beraat", "X")).toMatch(/uygulanmaz/);
    expect(demeanorNote("mahkumiyet", "X")).toBe("X");
  });

  it.each(cases.map((c) => [c.id, c] as const))("%s: hüküm türü hâkim senaryosunun doğru hükmüyle ve cezayla uyumlu", (_, c) => {
    const v = verdictSummary(c);
    expect(v.articles).not.toMatch(/TCK (m\.)?CMK|m\.CMK/);
    // Beraat / düşmede ceza hesabı olmaz
    if (c.outcome === "beraat" || c.outcome === "dusme") expect(caseCounts(c)).toHaveLength(0);
    const judge = c.trials?.hakim;
    if (!judge) return;
    const verdicts = judge.scenes.flatMap((s) =>
      s.steps.flatMap((st) =>
        st.kind === "choice" && st.verdictPart?.startsWith("Hüküm") ? [st.options.find((o) => o.type === "dogru")!.text] : [],
      ),
    );
    expect(verdicts.length, "Hüküm sorusu").toBeGreaterThan(0);
    const all = verdicts.join(" ").toLocaleLowerCase("tr");
    if (c.outcome === "beraat") expect(all).not.toMatch(/mahkûmiyet/);
    if (c.outcome === "mahkumiyet") expect(all).not.toMatch(/beraat/);
    if (c.outcome === "kismen_beraat") expect(all).toMatch(/mahkûmiyet[\s\S]*beraat/);
    if (c.outcome === "dusme") expect(all).toMatch(/düşme/);
  });
});

describe("karne dökümü", () => {
  it("sorulmayan ölçütün payı diğerlerine dağılır; paylar 100 eder", () => {
    const rows = criterionBreakdown({
      byCriterion: { nitelendirme: { earned: 35, max: 40 }, delil: { earned: 0, max: 0 }, gerekce: { earned: 10, max: 20 } },
    });
    expect(rows.find((r) => r.criterion === "delil")).toMatchObject({ percent: null, share: 0 });
    expect(rows.find((r) => r.criterion === "nitelendirme")).toMatchObject({ percent: 88, share: 55 });
    expect(rows.find((r) => r.criterion === "gerekce")).toMatchObject({ percent: 50, share: 45 });
  });
});
