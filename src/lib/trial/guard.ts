import { z } from "zod";
import type { Case } from "@/lib/cases/schema";

/** Yapay zekânın döndürmesi gereken yanıt biçimi. */
export const AiReplySchema = z.object({
  speaker: z.string(),
  emotion: z.enum(["sakin", "sinirli", "saskin", "gergin", "uzgun"]).default("sakin"),
  text: z.string().min(1),
  citedEvidence: z.array(z.string()).default([]),
});
export type AiReply = z.infer<typeof AiReplySchema>;

export const VerdictSchema = z.object({
  text: z.string(),
  scores: z.object({
    nitelendirme: z.number().min(0).max(30),
    delil: z.number().min(0).max(25),
    gerekce: z.number().min(0).max(25),
  }),
  feedback: z.array(z.string()),
});
export type Verdict = z.infer<typeof VerdictSchema>;

/** Model çıktısından ilk JSON nesnesini ayıklar (```json bloklarına toleranslı). */
export function extractJson(raw: string): unknown {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end <= start) throw new Error("Yanıtta JSON bulunamadı");
  return JSON.parse(raw.slice(start, end + 1));
}

export interface GuardResult {
  ok: boolean;
  problems: string[];
}

/**
 * Uydurma kontrolü: yapay zekâ dosyada olmayan bir delile atıf yapamaz ve
 * izin verilmeyen bir konuşmacı adına konuşamaz.
 */
export function checkReply(reply: AiReply, c: Case, allowedSpeakers: string[]): GuardResult {
  const problems: string[] = [];
  const evidenceIds = new Set(c.evidence.map((e) => e.id));

  for (const id of reply.citedEvidence) {
    if (!evidenceIds.has(id)) problems.push(`Dosyada olmayan delil: ${id}`);
  }
  // Metinde geçen "D7" gibi atıflar da kontrol edilir.
  for (const m of reply.text.matchAll(/\bD\d+\b/g)) {
    if (!evidenceIds.has(m[0])) problems.push(`Metinde dosyada olmayan delil: ${m[0]}`);
  }
  if (!allowedSpeakers.includes(reply.speaker)) {
    problems.push(`Bu aşamada konuşamayacak taraf: ${reply.speaker}`);
  }
  return { ok: problems.length === 0, problems };
}
