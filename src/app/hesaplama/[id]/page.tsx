import { notFound } from "next/navigation";
import { getCase, loadAllCases, toPublicCase } from "@/lib/cases/repository";
import SentencingWorkshop from "@/components/SentencingWorkshop";

export function generateStaticParams() {
  return loadAllCases().map((c) => ({ id: c.id }));
}

export default async function SentencingPage({ params }: PageProps<"/hesaplama/[id]">) {
  const { id } = await params;
  const c = getCase(id);
  if (!c) notFound();
  return <SentencingWorkshop caseData={toPublicCase(c)} />;
}
