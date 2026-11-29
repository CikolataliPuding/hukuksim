import { notFound } from "next/navigation";
import { getCase, loadAllCases, toPublicCase } from "@/lib/cases/repository";
import { calculate, formatDuration, STEP_LABELS } from "@/lib/sentencing/engine";
import HearingRoom from "@/components/HearingRoom";

export function generateStaticParams() {
  return loadAllCases().flatMap((c) =>
    (["savci", "mudafi"] as const)
      .filter((rol) => c.trials?.[rol])
      .map((rol) => ({ id: c.id, rol })),
  );
}

export default async function TrialPage({ params }: PageProps<"/durusma/[id]/[rol]">) {
  const { id, rol } = await params;
  const c = getCase(id);
  if (!c || (rol !== "savci" && rol !== "mudafi")) notFound();
  const trial = c.trials?.[rol];
  if (!trial) notFound();

  // Ceza her zaman kural motorundan gelir (CLAUDE.md karar 2).
  const articles = c.qualification.correct.map((a) => `m.${a.article}`).join(", ");
  const result = c.sentencing ? calculate(c.sentencing.baseDays, c.sentencing.steps) : null;
  const sentence = result && {
    text: formatDuration(result.finalDays),
    base: formatDuration(result.baseDays),
    rows: result.trace.map((r) => ({
      label: `${STEP_LABELS[r.step.kind]} (m.${r.step.article}) ${r.step.direction === "artir" ? "+" : "−"}${r.step.fraction[0]}/${r.step.fraction[1]}`,
      after: formatDuration(r.after),
    })),
  };

  return (
    <HearingRoom
      caseData={toPublicCase(c)}
      trial={trial}
      articles={articles}
      sentence={sentence}
      ruling={c.ruling ?? null}
      variations={c.variations}
    />
  );
}
