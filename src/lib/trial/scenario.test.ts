import { describe, expect, it } from "vitest";
import path from "node:path";
import { PHASE_IDS, type Case, type Step, type Trial } from "@/lib/cases/schema";
import { loadCasesFrom } from "@/lib/cases/load";
import { PHASES } from "./phases";
import {
  begin,
  choose,
  currentStep,
  lastOutcome,
  orderOptions,
  presentEvidence,
  proceed,
  score,
  validateTrial,
  type PlayState,
} from "./scenario";

const cases: Case[] = loadCasesFrom(path.join(process.cwd(), "data", "cases"));

const trials = cases.flatMap((c) =>
  (["savci", "mudafi"] as const).flatMap((r) => (c.trials?.[r] ? [{ c, trial: c.trials[r]! }] : [])),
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

function play(trial: Trial, pick: Picker): PlayState {
  let st = begin(trial);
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

  it("hep doğru oynayınca 100 puan, gizli sahneler açılır, hata yok", () => {
    const st = play(trial, best);
    const r = score(trial, st);
    expect(r.total).toBe(100);
    expect(r.mistakes).toEqual([]);
    expect(new Set(st.visited)).toEqual(new Set(trial.scenes.map((s) => s.id)));
  });

  it("hep en kötü oynayınca 0 puan ve her adım için geri bildirim", () => {
    const st = play(trial, worst(ctx(c).evidenceIds));
    const r = score(trial, st);
    expect(r.total).toBe(0);
    expect(r.mistakes.length).toBe(st.answers.length);
    expect(r.mistakes.every((m) => m.feedback.length > 0)).toBe(true);
  });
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
