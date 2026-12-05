/**
 * Karne paylaşımı — sunucu ve hesap gerektirmez.
 *
 * Öğrencinin cevapları kısa bir koda çevrilir (JSON → base64url) ve bağlantının # kısmında taşınır:
 *   /karne/<vaka>/<rol>#<kod>
 * Karne ve sınıf sayfaları puanı bu koddan, oyunla aynı `score` fonksiyonuyla yeniden hesaplar;
 * kodun içinde puan yazmaz. Kod şifreli değildir ve imzasızdır: öğrenci cevaplarını elle değiştirebilir.
 * (Pilot için kabul edildi; doğru cevaplar zaten istemci paketinde.)
 */
import { z } from "zod";
import { DEMEANORS, type Trial } from "@/lib/cases/schema";
import { score, type Answer, type PlayState, type ScoreResult } from "@/lib/trial/scenario";

export const REPORT_VERSION = 1;
const MAX_NAME = 40;

const ReportSchema = z.object({
  v: z.literal(REPORT_VERSION),
  /** vaka kimliği */
  c: z.string().regex(/^[a-z0-9-]{1,60}$/),
  /** rol */
  r: z.enum(["savci", "mudafi", "hakim"]),
  /** sanığın tutumu */
  d: z.enum(DEMEANORS).nullable(),
  /** cevaplar: "sahneIndeksi.adımIndeksi.seçenek" ya da "sahne.adım.Dn" (delil) */
  a: z.array(z.string().regex(/^\d{1,2}\.\d{1,2}\.(?:[a-d]|D\d{1,3})$/)).max(80),
  /** "Ya şöyle olsaydı?" cevapları: varyasyon kimliği → seçenek */
  w: z.record(z.string().max(40), z.string().regex(/^[a-d]$/)).default({}),
  /** öğrencinin yazdığı ad / numara (isteğe bağlı) */
  n: z.string().max(MAX_NAME).default(""),
  /** tarih, YYYY-AA-GG */
  t: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});
export type Report = z.output<typeof ReportSchema>;

function toBase64Url(s: string): string {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(s: string): string {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  const bin = atob(b64);
  return new TextDecoder().decode(Uint8Array.from(bin, (ch) => ch.charCodeAt(0)));
}

export function buildReport(
  caseId: string,
  trial: Trial,
  state: Pick<PlayState, "answers" | "demeanor">,
  extras: { name?: string; whatIf?: Record<string, string>; date?: Date } = {},
): Report {
  const idx = new Map(trial.scenes.map((s, i) => [s.id, i]));
  return {
    v: REPORT_VERSION,
    c: caseId,
    r: trial.role,
    d: state.demeanor,
    a: state.answers.map(
      (x) => `${idx.get(x.sceneId)}.${x.stepIndex}.${x.kind === "choice" ? x.optionId : x.evidenceId}`,
    ),
    w: extras.whatIf ?? {},
    n: (extras.name ?? "").trim().slice(0, MAX_NAME),
    t: (extras.date ?? new Date()).toISOString().slice(0, 10),
  };
}

export function encodeReport(r: Report): string {
  return toBase64Url(JSON.stringify(r));
}

/** Kodu ya da kodu içeren bağlantıyı çözer; geçersizse null. */
export function decodeReport(input: string): Report | null {
  const code = input.trim().split("#").pop()!.trim();
  if (!code || code.length > 4000) return null;
  try {
    const parsed = ReportSchema.safeParse(JSON.parse(fromBase64Url(code)));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function reportPath(r: Report): string {
  return `/karne/${r.c}/${r.r}#${encodeReport(r)}`;
}

/** Koddaki cevapları senaryoya göre doğrular ve oyun cevaplarına çevirir; uymuyorsa null. */
export function answersFromReport(trial: Trial, r: Report): Answer[] | null {
  const out: Answer[] = [];
  for (const a of r.a) {
    const [si, st, pick] = a.split(".");
    const scene = trial.scenes[Number(si)];
    const step = scene?.steps[Number(st)];
    if (!scene || !step) return null;
    if (step.kind === "choice") {
      if (!step.options.some((o) => o.id === pick)) return null;
      out.push({ sceneId: scene.id, stepIndex: Number(st), kind: "choice", optionId: pick });
    } else {
      if (!/^D\d+$/.test(pick)) return null;
      out.push({ sceneId: scene.id, stepIndex: Number(st), kind: "evidence", evidenceId: pick, correct: step.correctEvidence.includes(pick) });
    }
  }
  return out;
}

export function scoreReport(trial: Trial, r: Report): ScoreResult | null {
  const answers = answersFromReport(trial, r);
  return answers ? score(trial, { answers } as PlayState) : null;
}

