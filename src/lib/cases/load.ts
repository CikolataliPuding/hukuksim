import fs from "node:fs";
import path from "node:path";
import { CaseSchema, TrialSchema, WizardSchema, type Case } from "./schema";

/**
 * Vaka klasörlerini okur. Yapı:
 *
 *   data/cases/<vaka-id>/vaka.json     olay, deliller, karakterler, nitelendirme, ceza
 *   data/cases/<vaka-id>/savci.json    savcı duruşma senaryosu (isteğe bağlı)
 *   data/cases/<vaka-id>/mudafi.json   müdafi duruşma senaryosu (isteğe bağlı)
 *   data/cases/<vaka-id>/hakim.json    hâkim duruşma senaryosu (isteğe bağlı)
 *   data/cases/<vaka-id>/nitelendirme.json  nitelendirme sihirbazı (isteğe bağlı)
 *
 * Senaryo dosyalarında `role` yazılmaz, dosya adından gelir. Her dosya ayrı
 * doğrulanır ki hata mesajı hangi dosyada olduğunu söylesin. Hatalı dosya build'i durdurur.
 *
 * server-only değildir: testler de bunu kullanır.
 */

export const ROLES = ["savci", "mudafi", "hakim"] as const;

function readJson(file: string): unknown {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (e) {
    throw new Error(`JSON okunamadı: ${file}\n${(e as Error).message}`);
  }
}

export function loadCaseDir(dir: string): Case {
  const name = path.basename(dir);
  const trials: Record<string, unknown> = {};
  for (const role of ROLES) {
    const file = path.join(dir, `${role}.json`);
    if (!fs.existsSync(file)) continue;
    const parsed = TrialSchema.safeParse({ role, ...(readJson(file) as object) });
    if (!parsed.success) throw new Error(`Senaryo geçersiz: ${name}/${role}.json\n${parsed.error.message}`);
    trials[role] = parsed.data;
  }
  let wizard: unknown;
  const wizardFile = path.join(dir, "nitelendirme.json");
  if (fs.existsSync(wizardFile)) {
    const w = WizardSchema.safeParse(readJson(wizardFile));
    if (!w.success) throw new Error(`Sihirbaz geçersiz: ${name}/nitelendirme.json\n${w.error.message}`);
    wizard = w.data;
  }
  const vakaFile = path.join(dir, "vaka.json");
  const parsed = CaseSchema.safeParse(readJson(vakaFile));
  if (!parsed.success) throw new Error(`Vaka dosyası geçersiz: ${name}/vaka.json\n${parsed.error.message}`);
  if (parsed.data.id !== name)
    throw new Error(`Klasör adı (${name}) ile vaka id'si (${parsed.data.id}) aynı olmalı`);
  return {
    ...parsed.data,
    trials: Object.keys(trials).length ? trials : undefined,
    wizard: wizard as Case["wizard"],
  };
}

export function loadCasesFrom(root: string): Case[] {
  return fs
    .readdirSync(root, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => loadCaseDir(path.join(root, d.name)));
}

export const CASES_DIR = path.join(process.cwd(), "data", "cases");
