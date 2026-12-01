import { notFound } from "next/navigation";
import { getCase, loadAllCases, toPublicCase } from "@/lib/cases/repository";
import SentencingWorkshop from "@/components/SentencingWorkshop";
import { isWorkshopCase } from "@/lib/sentencing/engine";

export function generateStaticParams() {
  return loadAllCases()
    .filter((c) => isWorkshopCase(c))
    .map((c) => ({ id: c.id }));
}

export default async function SentencingPage({ params }: PageProps<"/hesaplama/[id]">) {
  const { id } = await params;
  const c = getCase(id);
  if (!c || !isWorkshopCase(c)) notFound();
  return <SentencingWorkshop caseData={toPublicCase(c)} />;
}
