import { z } from "zod";
import { getCase } from "@/lib/cases/repository";
import { SentencingStepSchema } from "@/lib/cases/schema";
import { calculate, checkStudent, formatDuration, isWorkshopCase, STEP_LABELS } from "@/lib/sentencing/engine";

const BodySchema = z.object({
  caseId: z.string(),
  baseDays: z.number().int().nonnegative(),
  steps: z.array(SentencingStepSchema.omit({ article: true, rationale: true })).max(15),
});

/** Öğrencinin ceza hesabını kontrol eder. Doğru cevap istemciye ancak kontrol sonrası gönderilir. */
export async function POST(request: Request) {
  const parsed = BodySchema.safeParse(await request.json());
  if (!parsed.success) return Response.json({ error: "Geçersiz istek" }, { status: 400 });
  const { caseId, baseDays, steps } = parsed.data;
  const c = getCase(caseId);
  if (!c) return Response.json({ error: "Vaka bulunamadı" }, { status: 404 });
  if (!c.sentencing || !isWorkshopCase(c) || c.sentencing.baseDays === undefined)
    return Response.json({ error: "Bu vakada ceza şeridi kullanılamıyor" }, { status: 404 });
  const expectedSpec = { baseDays: c.sentencing.baseDays, steps: c.sentencing.steps };
  if (steps.some((s) => !s.fraction)) return Response.json({ error: "Her adımın oranı olmalı" }, { status: 400 });

  const studentSteps = steps.map((s) => ({ ...s, article: "-", rationale: "-" }));
  const result = checkStudent(expectedSpec, { baseDays, steps: studentSteps });
  const student = calculate(baseDays, studentSteps);
  const expected = calculate(expectedSpec.baseDays, expectedSpec.steps);

  const fmt = (t: typeof student) =>
    t.trace.map((r) => ({
      label: STEP_LABELS[r.step.kind],
      article: r.step.article,
      operation: `${r.step.direction === "artir" ? "+" : "−"} ${r.step.fraction?.[0]}/${r.step.fraction?.[1]}`,
      before: formatDuration(r.before),
      after: formatDuration(r.after),
      rationale: r.step.rationale,
    }));

  return Response.json({
    correct: result.correct,
    feedback: result.feedback,
    student: { final: formatDuration(student.finalDays), trace: fmt(student) },
    expected: {
      base: formatDuration(expected.baseDays),
      baseRationale: c.sentencing.baseRationale,
      final: formatDuration(expected.finalDays),
      trace: fmt(expected),
    },
  });
}
