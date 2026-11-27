import "server-only";
import fs from "node:fs";
import path from "node:path";
import { CaseSchema, type Case } from "./schema";

const CASES_DIR = path.join(process.cwd(), "data", "cases");

/** Tüm vaka dosyalarını okur ve şemaya göre doğrular. Hatalı dosya build'i durdurur. */
export function loadAllCases(): Case[] {
  return fs
    .readdirSync(CASES_DIR)
    .filter((f) => f.endsWith(".json"))
    .map((f) => {
      const raw = JSON.parse(fs.readFileSync(path.join(CASES_DIR, f), "utf8"));
      const parsed = CaseSchema.safeParse(raw);
      if (!parsed.success) {
        throw new Error(`Vaka dosyası geçersiz: ${f}\n${parsed.error.message}`);
      }
      return parsed.data;
    });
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
    narrative: c.narrative,
    evidence: c.evidence.map(({ id, title, type, content }) => ({ id, title, type, content })),
    characters: c.characters.map(({ id, name, role }) => ({ id, name, role })),
  };
}

export type PublicCase = ReturnType<typeof toPublicCase>;
