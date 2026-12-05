import type { Trial } from "@/lib/cases/schema";

/**
 * Öğrenci ilerlemesi — saf fonksiyonlar (depolama: progress-client.ts).
 *
 * Seviye kilidi: Seviye N+1, öğrenci Seviye N'deki en az KILIT_VAKA_SAYISI farklı vakada
 * (savcı ya da müdafi, hangisi olursa) GECME_PUANI ve üstü aldığında açılır. Seviyede daha az
 * vaka varsa hepsi yeterlidir. İleride kariyer modu bu kuralın üzerine kurulabilir.
 * TASLAK — eşikler pilot sonrası öğrenci verisiyle ayarlanacak.
 */
export const GECME_PUANI = 70;
export const KILIT_VAKA_SAYISI = 2;

export type Role = "savci" | "mudafi" | "hakim";
export type Level = 1 | 2 | 3;

export interface Progress {
  /** "vakaId/rol" → en yüksek puan (0–100) */
  best: Record<string, number>;
  /** Hoca / deneme modu: tüm seviyeler açık */
  unlockAll: boolean;
}

export const EMPTY_PROGRESS: Progress = { best: {}, unlockAll: false };

export const scoreKey = (caseId: string, role: Role) => `${caseId}/${role}`;

export function recordScore(p: Progress, caseId: string, role: Role, score: number): Progress {
  const key = scoreKey(caseId, role);
  if ((p.best[key] ?? -1) >= score) return p;
  return { ...p, best: { ...p.best, [key]: score } };
}

/** Vakanın bütün rollerindeki en yüksek puan; hiç oynanmadıysa null. */
export function bestForCase(p: Progress, caseId: string): number | null {
  const scores = (["savci", "mudafi", "hakim"] as const)
    .map((r) => p.best[scoreKey(caseId, r)])
    .filter((s): s is number => typeof s === "number");
  return scores.length ? Math.max(...scores) : null;
}

export function isLevelUnlocked(
  level: Level,
  cases: { id: string; level: Level }[],
  p: Progress,
): boolean {
  if (level === 1 || p.unlockAll) return true;
  const previous = cases.filter((c) => c.level === level - 1);
  if (previous.length === 0) return isLevelUnlocked((level - 1) as Level, cases, p);
  const passed = previous.filter((c) => (bestForCase(p, c.id) ?? 0) >= GECME_PUANI).length;
  return passed >= Math.min(KILIT_VAKA_SAYISI, previous.length);
}

/** Kilidi açmak için kaç vaka daha geçilmeli (arayüzde ipucu olarak). */
export function casesToUnlock(
  level: Level,
  cases: { id: string; level: Level }[],
  p: Progress,
): number {
  if (isLevelUnlocked(level, cases, p)) return 0;
  const previous = cases.filter((c) => c.level === level - 1);
  const passed = previous.filter((c) => (bestForCase(p, c.id) ?? 0) >= GECME_PUANI).length;
  return Math.min(KILIT_VAKA_SAYISI, previous.length) - passed;
}

/**
 * Tahmini süre (dakika): soru başına ~1,5 dk okuma + karar, delil adımı ~1 dk, sahne başına
 * ~0,5 dk diyalog. 5'e yuvarlanır. İki rolden uzun olanı esas alınır.
 */
export function estimateMinutes(trials: (Trial | undefined)[]): number {
  const one = (t: Trial) =>
    t.scenes.reduce(
      (sum, s) =>
        sum +
        0.5 +
        s.steps.reduce((a, st) => a + (st.kind === "choice" ? 1.5 : 1), 0),
      0,
    );
  const mins = Math.max(0, ...trials.filter((t): t is Trial => !!t).map(one));
  return Math.max(5, Math.round(mins / 5) * 5);
}

/** Depodan okunan bilinmeyen veriyi güvenle Progress'e çevirir. */
export function parseProgress(raw: unknown): Progress {
  if (!raw || typeof raw !== "object") return EMPTY_PROGRESS;
  const r = raw as Record<string, unknown>;
  const best: Record<string, number> = {};
  if (r.best && typeof r.best === "object") {
    for (const [k, v] of Object.entries(r.best as Record<string, unknown>)) {
      if (typeof v === "number" && v >= 0 && v <= 100) best[k] = v;
    }
  }
  return { best, unlockAll: r.unlockAll === true };
}
