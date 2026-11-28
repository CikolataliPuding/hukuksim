import { notFound } from "next/navigation";
import { getCase, loadAllCases, toPublicCase } from "@/lib/cases/repository";
import TrialRoom from "@/components/TrialRoom";

export function generateStaticParams() {
  return loadAllCases().flatMap((c) => [
    { id: c.id, rol: "savci" },
    { id: c.id, rol: "mudafi" },
  ]);
}

export default async function FreeTrialPage({ params }: PageProps<"/serbest/[id]/[rol]">) {
  const { id, rol } = await params;
  const c = getCase(id);
  if (!c || (rol !== "savci" && rol !== "mudafi")) notFound();
  return <TrialRoom caseData={toPublicCase(c)} role={rol} />;
}
