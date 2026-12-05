import { notFound } from "next/navigation";
import { getCase, loadAllCases } from "@/lib/cases/repository";
import { HEARING_ROLES, type HearingRole } from "@/lib/trial/phases";
import ReportView from "@/components/ReportView";

const isHearingRole = (r: string): r is HearingRole => (HEARING_ROLES as readonly string[]).includes(r);

export function generateStaticParams() {
  return loadAllCases().flatMap((c) =>
    HEARING_ROLES.filter((rol) => c.trials?.[rol]).map((rol) => ({ id: c.id, rol })),
  );
}

export default async function ReportPage({ params }: PageProps<"/karne/[id]/[rol]">) {
  const { id, rol } = await params;
  const c = getCase(id);
  if (!c || !isHearingRole(rol)) notFound();
  const trial = c.trials?.[rol];
  if (!trial) notFound();
  return <ReportView caseId={c.id} title={c.title} level={c.level} trial={trial} variations={c.variations} />;
}
