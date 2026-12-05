import { describe, expect, it } from "vitest";
import path from "node:path";
import { PHASE_IDS, type Case, type Demeanor, type Step, type Trial } from "@/lib/cases/schema";
import { loadCasesFrom } from "@/lib/cases/load";
import { PHASES } from "./phases";
import {
  begin,
  choose,
  currentStep,
  lastOutcome,
  orderOptions,
  pickDemeanor,
  presentEvidence,
  proceed,
  score,
  validateTrial,
  verdictParts,
  type PlayState,
} from "./scenario";

const cases: Case[] = loadCasesFrom(path.join(process.cwd(), "data", "cases"));

const trials = cases.flatMap((c) =>
  (["savci", "mudafi", "hakim"] as const).flatMap((r) => (c.trials?.[r] ? [{ c, trial: c.trials[r]! }] : [])),
);

const ctx = (c: Case) => ({
  evidenceIds: c.evidence.map((e) => e.id),
  characterIds: c.characters.map((x) => x.id),
});

type Picker = (step: Step) => string;
const best: Picker = (s) =>
  s.kind === "choice" ? s.options.find((o) => o.type === "dogru")!.id : s.correctEvidence[0];
const worst =
  (evidenceIds: string[]): Picker =>
  (s) =>
    s.kind === "choice"
      ? [...s.options].sort((a, b) => a.points - b.points)[0].id
      : evidenceIds.find((e) => !s.correctEvidence.includes(e))!;

function play(trial: Trial, pick: Picker, demeanor?: Demeanor | null): PlayState {
  let st = begin(trial, demeanor);
  for (let guard = 0; st.sceneId !== null; guard++) {
    if (guard > 200) throw new Error("Duruşma bitmiyor");
    const step = currentStep(trial, st)!;
    st =
      step.kind === "choice"
        ? choose(trial, st, pick(step))
        : presentEvidence(trial, st, pick(step));
    st = proceed(trial, st);
  }
  return st;
}

it("şemadaki aşama listesi phases.ts ile aynı", () => {
  expect([...PHASE_IDS]).toEqual(PHASES.map((p) => p.id));
});

it("Kantin Kavgası'nın savcı ve müdafi senaryosu var, ikisi de taslak", () => {
  const k = cases.find((c) => c.id === "kantin-kavgasi")!;
  expect(k.trials?.savci?.verified).toBe(false);
  expect(k.trials?.mudafi?.verified).toBe(false);
});

describe.each(trials.map((t) => [`${t.c.id}/${t.trial.role}`, t] as const))("%s", (_, { c, trial }) => {
  it("geçerli: delil ve sahne referansları, ulaşılabilirlik, ölü uç yok", () => {
    expect(validateTrial(trial, ctx(c))).toEqual([]);
  });

  it("rolün sanıkları vakadaki sanıklardan; birden fazla sanıkta müdafi kimi savunduğunu yazar", () => {
    const sanik = c.characters.filter((x) => x.role === "sanik").map((x) => x.id);
    for (const d of trial.defendants ?? []) expect(sanik, `${d} sanık değil`).toContain(d);
    if (trial.role === "mudafi" && sanik.length > 1) expect(trial.defendants?.length ?? 0).toBeGreaterThan(0);
  });

  it("ana hat 6–10 sahne", () => {
    let n = 0;
    for (let id: string | null = trial.scenes[0].id; id; n++)
      id = trial.scenes.find((s) => s.id === id)!.next;
    expect(n).toBeGreaterThanOrEqual(6);
    expect(n).toBeLessThanOrEqual(10);
  });

  it("en fazla 2 gerçek dallanma", () => {
    const unlocks = trial.scenes.flatMap((s) =>
      s.steps.flatMap((st) => (st.kind === "choice" ? st.options.filter((o) => o.unlocksScene) : [])),
    );
    expect(unlocks.length).toBeLessThanOrEqual(2);
  });

  const choiceSteps = trial.scenes.flatMap((s) =>
    s.steps.flatMap((st) => (st.kind === "choice" ? [{ scene: s.id, st }] : [])),
  );

  it("her soruda 4 seçenek ve uzunlukları birbirine yakın (en uzun / en kısa ≤ 1,3)", () => {
    for (const { scene, st } of choiceSteps) {
      expect(st.options.length, scene).toBe(4);
      const L = st.options.map((o) => o.text.length);
      expect(Math.max(...L) / Math.min(...L), scene).toBeLessThanOrEqual(1.3);
    }
  });

  it("doğru cevap uzunluğundan tahmin edilemiyor (en uzun olduğu soru oranı ≤ %35)", () => {
    const longest = choiceSteps.filter(({ st }) => {
      const L = st.options.map((o) => o.text.length);
      return st.options.find((o) => o.type === "dogru")!.text.length === Math.max(...L);
    }).length;
    expect(longest / choiceSteps.length).toBeLessThanOrEqual(0.35);
  });

  it("delil atfı ipucu değil: yanlış seçeneklerin de çoğu delil ya da madde gösteriyor", () => {
    const cites = /\(D\d|TCK|\d+\/\d/;
    const wrong = choiceSteps.flatMap(({ st }) => st.options.filter((o) => o.type !== "dogru"));
    const citing = wrong.filter((o) => cites.test(o.text)).length;
    expect(citing / wrong.length).toBeGreaterThanOrEqual(0.6);
  });

  it("gösterilen sırada doğru cevap hep aynı yerde değil", () => {
    const positions = new Set(
      choiceSteps.map(({ scene, st }) =>
        orderOptions(st.options, `${scene}/0/0`).findIndex((o) => o.type === "dogru"),
      ),
    );
    expect(positions.size).toBeGreaterThanOrEqual(3);
  });

  const demeanors: (Demeanor | null)[] = trial.demeanors ?? [null];

  it("her tutumda hep doğru oynayınca 100 puan, hata yok; tutumlar birlikte bütün sahneleri gezer", () => {
    const seen = new Set<string>();
    for (const d of demeanors) {
      const st = play(trial, best, d);
      const r = score(trial, st);
      expect(r.total, `tutum: ${d}`).toBe(100);
      expect(r.mistakes, `tutum: ${d}`).toEqual([]);
      st.visited.forEach((v) => seen.add(v));
    }
    expect(seen).toEqual(new Set(trial.scenes.map((s) => s.id)));
  });

  it("her tutumda hep en kötü oynayınca 0 puan ve her adım için geri bildirim", () => {
    for (const d of demeanors) {
      const st = play(trial, worst(ctx(c).evidenceIds), d);
      const r = score(trial, st);
      expect(r.total, `tutum: ${d}`).toBe(0);
      expect(r.mistakes.length).toBe(st.answers.length);
      expect(r.mistakes.every((m) => m.feedback.length > 0)).toBe(true);
    }
  });

  if (trial.role === "hakim") {
    it("hâkim: hükmü oluşturan sorular işaretli (en az hüküm türü) ve en iyi oyunda hepsi listelenir", () => {
      const marked = trial.scenes.flatMap((s) => s.steps).filter((st) => st.kind === "choice" && st.verdictPart);
      expect(marked.length).toBeGreaterThanOrEqual(2);
      const st = play(trial, best, trial.demeanors?.[0] ?? null);
      const parts = verdictParts(trial, st);
      expect(parts.length).toBeGreaterThanOrEqual(2);
      expect(parts.every((p) => p.type === "dogru")).toBe(true);
    });
    it("hâkim senaryosunda karakter olarak 'hakim' konuşmaz (hâkim öğrencidir)", () => {
      const lines = trial.scenes.flatMap((s) => [...s.intro, ...s.steps.flatMap((st) => (st.kind === "choice" ? st.options.flatMap((o) => o.response) : [st.claim, ...st.onCorrect, ...st.onWrong]))]);
      expect(lines.filter((l) => l.speaker === "hakim").length).toBeLessThanOrEqual(lines.length / 4);
    });
  }

  if (trial.demeanors) {
    it("yalan, inkâr ve mağduru suçlama tutumları pişmanlıktan daha uzun (ek gerekçe adımı)", () => {
      const steps = (d: Demeanor) => play(trial, best, d).answers.length;
      const base = trial.demeanors!.includes("pisman") ? steps("pisman") : Math.min(...trial.demeanors!.map(steps));
      for (const d of ["inkar", "magduru_suclar", "yalan"] as const)
        if (trial.demeanors!.includes(d)) expect(steps(d), d).toBeGreaterThan(base);
    });
  }
});

describe("validateTrial", () => {
  const { c, trial } = trials[0];
  it("geçersiz delil ve sahne referanslarını yakalar", () => {
    const broken: Trial = structuredClone(trial);
    const s = broken.scenes[0];
    s.next = "yok-boyle-sahne";
    const errs = validateTrial(broken, ctx(c));
    expect(errs.some((e) => e.includes("next geçersiz"))).toBe(true);
    expect(errs.some((e) => e.includes("Ulaşılamayan"))).toBe(true);
  });

  it("döngüyü yakalar", () => {
    const broken: Trial = structuredClone(trial);
    broken.scenes[broken.scenes.length - 1].next = broken.scenes[0].id;
    expect(validateTrial(broken, ctx(c)).some((e) => e.includes("Döngü"))).toBe(true);
  });
});

describe("tutum motoru", () => {
  const line = (text: string, variants?: Demeanor[]) => ({ speaker: "hakim", text, variants });
  const opt = (type: "dogru" | "tuzak" | "kismen") => ({
    id: type, text: type, type, points: type === "dogru" ? 10 : type === "kismen" ? 5 : 0,
    criterion: "gerekce" as const, response: [], feedback: "f",
  });
  const q = (prompt: string, variants?: Demeanor[]) => ({
    kind: "choice" as const, prompt, variants, options: [opt("dogru"), opt("kismen"), opt("tuzak")],
  });
  const t: Trial = {
    role: "savci", verified: false, demeanors: ["pisman", "yalan"],
    scenes: [{ id: "son", title: "Son söz", phase: "savunma", goal: "g",
      intro: [line("ortak"), line("özür dilerim", ["pisman"]), line("orada değildim", ["yalan"])],
      steps: [q("yalan nasıl değerlendirilir?", ["yalan"]), q("takdiri indirim?")], next: null }],
  };

  it("tutuma uymayan replik ve adımlar atlanır", () => {
    const p = begin(t, "pisman");
    const texts = p.log.flatMap((e) => (e.kind === "line" ? [e.line.text] : []));
    expect(texts).toEqual(["ortak", "özür dilerim"]);
    expect((currentStep(t, p) as Extract<Step, { kind: "choice" }>).prompt).toBe("takdiri indirim?");
    const y = begin(t, "yalan");
    expect((currentStep(t, y) as Extract<Step, { kind: "choice" }>).prompt).toBe("yalan nasıl değerlendirilir?");
  });

  it("aynı anahtar aynı tutumu seçer; doğrulama bilinmeyen tutumu yakalar", () => {
    expect(pickDemeanor(t, "k")).toBe(pickDemeanor(t, "k"));
    const bad: Trial = { ...t, demeanors: ["pisman", "susar"] };
    expect(validateTrial(bad, { evidenceIds: [], characterIds: [] }).some((e) => e.includes("yalan"))).toBe(true);
  });
});

describe("motor", () => {
  const { trial } = trials[0];
  it("orderOptions deterministik ve seçenek kaybetmiyor", () => {
    const opts = (trial.scenes[0].steps[0] as Extract<Step, { kind: "choice" }>).options;
    const a = orderOptions(opts, "k");
    expect(orderOptions(opts, "k")).toEqual(a);
    expect([...a].sort((x, y) => x.id.localeCompare(y.id))).toEqual(opts);
  });

  it("lastOutcome son cevabın türünü ve geri bildirimini verir", () => {
    let st = begin(trial);
    expect(lastOutcome(trial, st)).toBeNull();
    const step = currentStep(trial, st) as Extract<Step, { kind: "choice" }>;
    const trap = step.options.find((o) => o.type === "tuzak")!;
    st = choose(trial, st, trap.id);
    expect(lastOutcome(trial, st)).toEqual({ type: "tuzak", feedback: trap.feedback });
  });

  it("cevap beklemeden ilerlemez, yanlış adımda hata verir", () => {
    const st = begin(trial);
    expect(proceed(trial, st)).toBe(st);
    expect(() => presentEvidence(trial, st, "D1")).toThrow();
  });
});
