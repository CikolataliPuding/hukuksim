import { describe, expect, it } from "vitest";
import path from "node:path";
import { loadCasesFrom } from "@/lib/cases/load";
import { WIZARD_STEP_KEYS, type WizardStep } from "@/lib/cases/schema";
import { checkStep, validateWizard, wizardScore } from "./wizard";

const step: WizardStep = {
  prompt: "?",
  options: [
    { text: "Doğru seçenek metni", correct: true, feedback: "evet" },
    { text: "Yanlış seçenek metni", correct: false, feedback: "hayır" },
  ],
  evidence: ["D1", "D2"],
  explanation: "açıklama",
};

describe("sihirbaz", () => {
  it("seçenek ve gerekçe delilini ayrı değerlendirir", () => {
    const r = checkStep("fiil", step, 0, ["D3", "D2"]);
    expect(r.optionCorrect).toBe(true);
    expect(r.evidenceOk).toBe(true);
    expect(checkStep("fiil", step, 1, ["D3"]).evidenceOk).toBe(false);
  });

  it("puan: doğru seçenek %70, doğru delil %30, beş adım üzerinden", () => {
    const all = (["fiil", "manevi", "hukukaUygunluk", "kusur", "sucTipi"] as const).map((k) =>
      checkStep(k, step, 0, ["D1"]),
    );
    expect(wizardScore(all)).toBe(100);
    const half = all.map((r, i) => (i < 5 ? { ...r, evidenceOk: false } : r));
    expect(wizardScore(half)).toBe(70);
  });

  it("yazılmış sihirbaz verileri geçerli (delil atıfları, doğru seçenek, uzunluk dengesi)", () => {
    for (const c of loadCasesFrom(path.join(process.cwd(), "data", "cases"))) {
      if (!c.wizard) continue;
      expect(c.wizard.verified, c.id).toBe(false);
      expect(validateWizard(c.wizard, c.evidence.map((e) => e.id)), c.id).toEqual([]);
      // Doğru cevap uzunluğundan tahmin edilememeli: en uzun seçeneğin doğru olduğu adım ≤ 2/5
      const tells = WIZARD_STEP_KEYS.filter((k) => {
        const opts = c.wizard![k].options;
        const max = Math.max(...opts.map((o) => o.text.length));
        return opts.some((o) => o.correct && o.text.length === max);
      }).length;
      expect(tells, `${c.id}: doğru seçenek ${tells}/5 adımda en uzun`).toBeLessThanOrEqual(2);
    }
  });
});
