import { z } from "zod";
import { getCase } from "@/lib/cases/repository";
import { aiEnabled, complete } from "@/lib/ai/client";
import { caseCounts, describeCounts } from "@/lib/sentencing/engine";
import { AiReplySchema, checkReply, extractJson, VerdictSchema, type AiReply } from "@/lib/trial/guard";
import { opponentOf, ROLE_LABELS, getPhase } from "@/lib/trial/phases";
import { buildCharacterPrompt, buildJudgePrompt, buildOpponentPrompt } from "@/lib/trial/prompts";

const BodySchema = z.object({
  caseId: z.string(),
  role: z.enum(["savci", "mudafi"]),
  phase: z.enum(["iddianame", "sorgu", "delil", "mutalaa", "savunma", "hukum"]),
  addressee: z.string().optional(),
  message: z.string().max(2000).default(""),
  history: z
    .array(z.object({ from: z.enum(["ogrenci", "ai"]), speaker: z.string(), text: z.string() }))
    .max(80)
    .default([]),
});

const transcript = (history: z.infer<typeof BodySchema>["history"]) =>
  history.map((m) => `${m.from === "ogrenci" ? "ÖĞRENCİ" : m.speaker.toUpperCase()}: ${m.text}`).join("\n");

export async function POST(request: Request) {
  const parsed = BodySchema.safeParse(await request.json());
  if (!parsed.success) return Response.json({ error: "Geçersiz istek" }, { status: 400 });
  const body = parsed.data;

  const c = getCase(body.caseId);
  if (!c) return Response.json({ error: "Vaka bulunamadı" }, { status: 404 });

  // ---- Hüküm: ceza kural motorundan, gerekçe ve puan hâkim modülünden ----
  if (body.phase === "hukum") {
    const counts = describeCounts(caseCounts(c));
    const sentence = counts.length ? { counts } : null;
    const sentenceText = counts.length
      ? counts.map((x) => (counts.length > 1 ? `${x.label}: ${x.text}` : x.text)).join("; ")
      : "Bu vakada ceza hesabı henüz tanımlanmadı";
    if (!aiEnabled()) {
      return Response.json({
        mock: true,
        sentence: { ...sentence, text: sentenceText },
        verdict: {
          text: `(Demo modu — API anahtarı yok) Mahkeme kararını açıkladı. Kural motoruna göre ceza: ${sentenceText}.`,
          scores: { nitelendirme: 0, delil: 0, gerekce: 0 },
          feedback: ["Gerçek değerlendirme için .env.local dosyasına ANTHROPIC_API_KEY ekleyin."],
        },
      });
    }
    const raw = await complete(
      buildJudgePrompt(c, body.role, sentenceText),
      `DURUŞMA KAYDI:\n${transcript(body.history)}`,
      1500,
    );
    const verdict = VerdictSchema.safeParse(extractJson(raw));
    if (!verdict.success) return Response.json({ error: "Hâkim yanıtı okunamadı" }, { status: 502 });
    return Response.json({ sentence: { ...sentence, text: sentenceText }, verdict: verdict.data });
  }

  // ---- Diğer aşamalar: karakter ya da karşı taraf konuşur ----
  const phase = getPhase(body.phase);
  if (phase.addressees === "yok") {
    return Response.json({ error: "Bu aşamada konuşma yapılmaz" }, { status: 400 });
  }

  let system: string;
  let allowed: string[];
  if (phase.addressees === "karakterler") {
    const target = body.addressee;
    if (!target || !c.characters.some((ch) => ch.id === target)) {
      return Response.json({ error: "Soru sorulacak karakteri seçin" }, { status: 400 });
    }
    system = buildCharacterPrompt(c, target);
    allowed = [target];
  } else {
    system = buildOpponentPrompt(c, body.role, body.phase);
    allowed = [opponentOf(body.role)];
  }

  if (!aiEnabled()) {
    const reply: AiReply = {
      speaker: allowed[0],
      emotion: "sakin",
      text: `(Demo modu — API anahtarı yok) ${phase.addressees === "karakterler" ? "Karakter" : ROLE_LABELS[opponentOf(body.role)]} burada cevap verecek.`,
      citedEvidence: [],
    };
    return Response.json({ mock: true, reply });
  }

  const userMsg = `ŞU ANA KADARKİ DURUŞMA:\n${transcript(body.history) || "(henüz konuşma yok)"}\n\nÖĞRENCİNİN YENİ SÖZÜ (${ROLE_LABELS[body.role]}):\n${body.message}`;

  // Uydurma kontrolü: başarısız olursa bir kez, sorunlar belirtilerek yeniden denenir.
  let problems: string[] = [];
  for (let attempt = 0; attempt < 2; attempt++) {
    const extra = problems.length
      ? `\n\nÖNCEKİ YANITIN REDDEDİLDİ: ${problems.join("; ")}. Kurallara uyarak yeniden yanıtla.`
      : "";
    try {
      const reply = AiReplySchema.parse(extractJson(await complete(system, userMsg + extra)));
      const guard = checkReply(reply, c, allowed);
      if (guard.ok) return Response.json({ reply });
      problems = guard.problems;
    } catch (e) {
      problems = [e instanceof Error ? e.message : "Biçim hatası"];
    }
  }
  return Response.json({
    reply: {
      speaker: allowed[0],
      emotion: "sakin",
      text: "Sayın Hâkim, bu konuda dosyadaki delillerin ötesinde bir beyanım yoktur.",
      citedEvidence: [],
    } satisfies AiReply,
    warning: problems,
  });
}
