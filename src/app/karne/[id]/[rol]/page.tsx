import { notFound } from "next/navigation";
import { getCase, loadAllCases } from "@/lib/cases/repository";
import ReportView from "@/components/ReportView";

export function generateStaticParams() {
  return loadAllCases().flatMap((c) =>
    (["savci", "mudafi"] as const).filter((rol) => c.trials?.[rol]).map((rol) => ({ id: c.id, rol })),
  );
}

export default async function ReportPage({ params }: PageProps<"/karne/[id]/[rol]">) {
  const { id, rol } = await params;
  const c = getCase(id);
  if (!c || (rol !== "savci" && rol !== "mudafi")) notFound();
  const trial = c.trials?.[rol];
  if (!trial) notFound();
  return <ReportView caseId={c.id} title={c.title} level={c.level} trial={trial} variations={c.variations} />;
}
