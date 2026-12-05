import { notFound } from "next/navigation";
import { getCase, loadAllCases, toPublicCase } from "@/lib/cases/repository";
import { HEARING_ROLES, type HearingRole } from "@/lib/trial/phases";
import { caseCounts, describeCounts, isWorkshopCase } from "@/lib/sentencing/engine";
import HearingRoom from "@/components/HearingRoom";

const isHearingRole = (r: string): r is HearingRole => (HEARING_ROLES as readonly string[]).includes(r);

export function generateStaticParams() {
  return loadAllCases().flatMap((c) =>
    HEARING_ROLES
      .filter((rol) => c.trials?.[rol])
      .map((rol) => ({ id: c.id, rol })),
  );
}

export default async function TrialPage({ params }: PageProps<"/durusma/[id]/[rol]">) {
  const { id, rol } = await params;
  const c = getCase(id);
  if (!c || !isHearingRole(rol)) notFound();
  const trial = c.trials?.[rol];
  if (!trial) notFound();

  // Ceza her zaman kural motorundan gelir (CLAUDE.md karar 2).
  const articles = c.qualification.correct.map((a) => `m.${a.article}`).join(", ");
  const sentences = describeCounts(caseCounts(c));

  return (
    <HearingRoom
      caseData={toPublicCase(c)}
      trial={trial}
      articles={articles}
      sentences={sentences}
      hasWorkshop={isWorkshopCase(c)}
      ruling={c.ruling ?? null}
      variations={c.variations}
    />
  );
}
