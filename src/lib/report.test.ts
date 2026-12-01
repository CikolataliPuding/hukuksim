import { describe, expect, it } from "vitest";
import path from "node:path";
import { loadCasesFrom } from "@/lib/cases/load";
import type { Step, Trial } from "@/lib/cases/schema";
import { begin, choose, currentStep, presentEvidence, proceed, score, type PlayState } from "@/lib/trial/scenario";
import { buildReport, decodeReport, encodeReport, reportPath, scoreReport } from "./report";

const cases = loadCasesFrom(path.join(process.cwd(), "data", "cases"));
const kantin = cases.find((c) => c.id === "kantin-kavgasi")!;

function playMixed(trial: Trial): PlayState {
  let st = begin(trial, trial.demeanors?.[2] ?? null);
  let i = 0;
  while (st.sceneId !== null) {
    const step = currentStep(trial, st) as Step;
    st =
      step.kind === "choice"
        ? choose(trial, st, step.options[i++ % step.options.length].id)
        : presentEvidence(trial, st, i++ % 2 ? step.correctEvidence[0] : "D1");
    st = proceed(trial, st);
  }
  return st;
}

describe("karne kodu", () => {
  for (const role of ["savci", "mudafi"] as const) {
    it(`${role}: kodla gidip gelince puan oyundakiyle aynı`, () => {
      const trial = kantin.trials![role]!;
      const st = playMixed(trial);
      const r = buildReport(kantin.id, trial, st, { name: "Ayşe Y. 2041", whatIf: { "v-yas": "a" }, date: new Date("2026-12-02") });
      const back = decodeReport(encodeReport(r))!;
      expect(back).toEqual(r);
      expect(scoreReport(trial, back)).toEqual(score(trial, st));
    });
  }

  it("bağlantının tamamını da çözer; Türkçe adı korur", () => {
    const trial = kantin.trials!.savci!;
    const r = buildReport(kantin.id, trial, playMixed(trial), { name: "Çağrı Şükrü İnce" });
    const back = decodeReport(`https://ornek.vercel.app${reportPath(r)}`)!;
    expect(back.n).toBe("Çağrı Şükrü İnce");
    expect(back.c).toBe("kantin-kavgasi");
  });

  it("bozuk ya da başka senaryoya ait kodu reddeder", () => {
    expect(decodeReport("bozuk-kod")).toBeNull();
    expect(decodeReport("")).toBeNull();
    const trial = kantin.trials!.savci!;
    const r = { ...buildReport(kantin.id, trial, playMixed(trial)), a: ["99.0.a"] };
    expect(scoreReport(trial, decodeReport(encodeReport(r))!)).toBeNull();
  });

  it("kod makul uzunlukta (bağlantıya sığar)", () => {
    for (const c of cases)
      for (const t of [c.trials?.savci, c.trials?.mudafi]) {
        if (!t) continue;
        const code = encodeReport(buildReport(c.id, t, playMixed(t), { name: "x".repeat(40) }));
        expect(code.length, c.id).toBeLessThan(1500);
      }
  });
});
