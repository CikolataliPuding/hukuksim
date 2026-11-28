import { describe, expect, it } from "vitest";
import {
  EMPTY_PROGRESS,
  bestForCase,
  casesToUnlock,
  estimateMinutes,
  isLevelUnlocked,
  parseProgress,
  recordScore,
  type Level,
} from "./progress";
import type { Trial } from "@/lib/cases/schema";

const cases: { id: string; level: Level }[] = [
  { id: "a", level: 1 },
  { id: "b", level: 1 },
  { id: "c", level: 1 },
  { id: "d", level: 2 },
  { id: "e", level: 3 },
];

describe("ilerleme", () => {
  it("en yüksek puanı tutar, düşük puanla geriye gitmez", () => {
    let p = recordScore(EMPTY_PROGRESS, "a", "savci", 60);
    p = recordScore(p, "a", "savci", 40);
    p = recordScore(p, "a", "mudafi", 80);
    expect(bestForCase(p, "a")).toBe(80);
    expect(bestForCase(p, "b")).toBeNull();
  });

  it("seviye 1 hep açık; seviye 2 için iki farklı seviye-1 vakasında ≥70 gerekir", () => {
    expect(isLevelUnlocked(1, cases, EMPTY_PROGRESS)).toBe(true);
    let p = recordScore(EMPTY_PROGRESS, "a", "savci", 90);
    p = recordScore(p, "a", "mudafi", 90); // aynı vaka iki kez sayılmaz
    expect(isLevelUnlocked(2, cases, p)).toBe(false);
    expect(casesToUnlock(2, cases, p)).toBe(1);
    p = recordScore(p, "b", "mudafi", 70);
    expect(isLevelUnlocked(2, cases, p)).toBe(true);
    expect(isLevelUnlocked(3, cases, p)).toBe(false);
  });

  it("seviyede tek vaka varsa o vaka yeterli; hoca modu her şeyi açar", () => {
    const p = recordScore(EMPTY_PROGRESS, "d", "savci", 75);
    expect(isLevelUnlocked(3, cases, p)).toBe(true);
    expect(isLevelUnlocked(3, cases, { ...EMPTY_PROGRESS, unlockAll: true })).toBe(true);
  });

  it("bozuk depo verisini güvenle okur", () => {
    expect(parseProgress("x")).toEqual(EMPTY_PROGRESS);
    expect(parseProgress({ best: { a: 50, b: "x", c: 500 }, unlockAll: "evet" })).toEqual({
      best: { a: 50 },
      unlockAll: false,
    });
  });

  it("tahmini süre 5'in katı ve en az 5 dakika", () => {
    const t = {
      role: "savci",
      verified: false,
      scenes: Array.from({ length: 7 }, (_, i) => ({
        id: `s${i}`,
        title: "",
        phase: "sorgu",
        goal: "",
        intro: [],
        steps: [{ kind: "choice", prompt: "", options: [] }],
        next: null,
      })),
    } as unknown as Trial;
    expect(estimateMinutes([t, undefined])).toBe(15);
    expect(estimateMinutes([])).toBe(5);
  });
});
