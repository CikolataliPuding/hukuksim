import { notFound } from "next/navigation";
import { getCase, loadAllCases, toPublicCase } from "@/lib/cases/repository";
import InvestigationDesk from "@/components/InvestigationDesk";

export function generateStaticParams() {
  return loadAllCases().map((c) => ({ id: c.id }));
}

/** Soruşturma masası: olay, zaman çizelgesi, deliller, kişiler, notlar. */
export default async function CasePage({ params }: PageProps<"/vaka/[id]">) {
  const { id } = await params;
  const full = getCase(id);
  if (!full) notFound();
  return <InvestigationDesk c={toPublicCase(full)} />;
}
