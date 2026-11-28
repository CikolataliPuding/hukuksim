import { notFound } from "next/navigation";
import { getCase, loadAllCases, toPublicCase } from "@/lib/cases/repository";
import SentencingWorkshop from "@/components/SentencingWorkshop";

export function generateStaticParams() {
  return loadAllCases()
    .filter((c) => c.sentencing)
    .map((c) => ({ id: c.id }));
}

export default async function SentencingPage({ params }: PageProps<"/hesaplama/[id]">) {
  const { id } = await params;
  const c = getCase(id);
  if (!c?.sentencing) notFound();
  return <SentencingWorkshop caseData={toPublicCase(c)} />;
}
