import "server-only";
import { CASES_DIR, loadCasesFrom } from "./load";
import type { Case } from "./schema";
import { isWorkshopCase } from "@/lib/sentencing/engine";
import { HEARING_ROLES } from "@/lib/trial/phases";

/** Tüm vakaları okur ve şemaya göre doğrular (klasör yapısı: load.ts). */
export function loadAllCases(): Case[] {
  return loadCasesFrom(CASES_DIR);
}

export function getCase(id: string): Case | undefined {
  return loadAllCases().find((c) => c.id === id);
}

/**
 * Öğrenciye gösterilebilecek kısım: cevaplar, puanlama notları ve karakterlerin
 * gizli bilgileri çıkarılır.
 */
export function toPublicCase(c: Case) {
  return {
    id: c.id,
    title: c.title,
    level: c.level,
    tags: c.tags,
    verified: c.verified,
    /** Ceza hesaplama atölyesi bu vakada açık mı? */
    hasSentencing: isWorkshopCase(c),
    /** Nitelendirme sihirbazı bu vakada var mı? */
    hasWizard: Boolean(c.wizard),
    narrative: c.narrative,
    /** "Ya şöyle olsaydı?": yalnızca değişen olgu (cevaplar duruşma sonunda) */
    whatIf: c.variations.filter((v) => v.question).map(({ id, change }) => ({ id, change })),
    summary: c.summary ?? null,
    timeline: c.timeline ?? [],
    roles: HEARING_ROLES.filter((r) => c.trials?.[r]),
    evidence: c.evidence.map(({ id, title, type, content }) => ({ id, title, type, content })),
    characters: c.characters.map(({ id, name, role, bio, personality, look }) => ({
      id,
      name,
      role,
      look: look ?? null,
      intro: bio ?? publicIntro(personality),
    })),
  };
}

/**
 * Karakter kartı tanıtımı: `bio` yoksa kişilik metninin yalnızca ilk, tarafsız parçası.
 * Kişilik metninin devamı bazen gizli bilgiye ipucu verdiğinden (ör. "ilk anlatımında …
 * söz etmez") kesilir.
 */
export function publicIntro(personality: string): string {
  const first = personality.split(/[;.]/)[0]?.trim() ?? "";
  return first.length > 90 ? first.slice(0, 87).trimEnd() + "…" : first;
}

export type PublicCase = ReturnType<typeof toPublicCase>;
