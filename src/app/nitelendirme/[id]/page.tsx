import { notFound } from "next/navigation";
import { getCase, loadAllCases, toPublicCase } from "@/lib/cases/repository";
import QualificationWizard from "@/components/QualificationWizard";

export function generateStaticParams() {
  return loadAllCases()
    .filter((c) => c.wizard)
    .map((c) => ({ id: c.id }));
}

export default async function WizardPage({ params }: PageProps<"/nitelendirme/[id]">) {
  const { id } = await params;
  const c = getCase(id);
  if (!c?.wizard) notFound();
  return <QualificationWizard caseData={toPublicCase(c)} wizard={c.wizard} />;
}
