import type { Metadata } from "next";
import LawSearch from "@/components/LawSearch";

export const metadata: Metadata = { title: "Madde rehberi — HukukSim" };

export default function LawPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-3xl font-semibold">Madde rehberi</h1>
      <p className="text-muted">
        Oyunda geçen TCK ve CMK maddelerinin başlıkları ve kısa açıklamaları. Numara (ör. <em>86/2</em>) ya da
        kelime (ör. <em>tahrik</em>) ile arayın.
      </p>
      <LawSearch />
    </div>
  );
}
