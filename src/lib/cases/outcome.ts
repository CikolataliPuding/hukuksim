/**
 * Hüküm ekranındaki metinler vakanın doğru hükmüne göre üretilir (beraatte ceza ve takdiri indirim
 * konuşulmaz; mahkûmiyette ceza yoksa nedeni söylenir). Saf fonksiyonlar, testli.
 */
import type { Case, CaseOutcome } from "./schema";

export const OUTCOME_LABELS: Record<CaseOutcome, string> = {
  mahkumiyet: "Mahkûmiyet",
  kismen_beraat: "Bir suçtan mahkûmiyet, diğerinden beraat",
  beraat: "Beraat",
  dusme: "Düşme",
};

/** Mahkûmiyet içeren hükümler (ceza ve takdiri indirim konuşulur) */
export const isConviction = (o: CaseOutcome) => o === "mahkumiyet" || o === "kismen_beraat";

/** "81/1" → "TCK 81/1"; "CMK 223/2" ve serbest metin ("El koyma (CMK)") olduğu gibi kalır. */
export function formatArticleRef(article: string): string {
  const a = article.trim();
  return /^\d/.test(a) ? `TCK ${a}` : a;
}

export function formatArticleRefs(refs: { article: string }[]): string {
  return refs.map((r) => formatArticleRef(r.article)).join(", ");
}

/** Hüküm ekranında ceza gösterilmiyorsa nedeni */
export function noSentenceReason(outcome: CaseOutcome): string {
  switch (outcome) {
    case "beraat":
      return "Doğru hüküm beraat olduğu için ceza ve takdiri indirim söz konusu değildir.";
    case "dusme":
      return "Doğru hüküm düşme olduğu için ceza ve takdiri indirim söz konusu değildir.";
    default:
      return "Doğru hüküm mahkûmiyettir; ancak kaynak kararda temel ceza ve oranlar bulunmadığından kural motoru bu vakada ceza miktarı göstermiyor (ceza elle yazılmaz).";
  }
}

/** Tutum kutusundaki not: beraat ve düşmede takdiri indirim uygulanmaz. */
export function demeanorNote(outcome: CaseOutcome, note: string): string {
  return isConviction(outcome)
    ? note
    : `${OUTCOME_LABELS[outcome]} kararında takdiri indirim (TCK 62) uygulanmaz; sanığın tutumu yalnızca duruşmadaki sorguyu ve değerlendirmeyi etkiledi.`;
}

export type VerdictSummary = {
  outcome: CaseOutcome;
  label: string;
  articles: string;
  articlesLabel: string;
  alternatives: { articles: string; reasoning: string }[];
};

export function verdictSummary(c: Pick<Case, "outcome" | "qualification">): VerdictSummary {
  return {
    outcome: c.outcome,
    label: OUTCOME_LABELS[c.outcome],
    articles: formatArticleRefs(c.qualification.correct),
    articlesLabel: isConviction(c.outcome) ? "Suç vasfı ve uygulanan hükümler" : "Dayanılan hükümler",
    alternatives: c.qualification.acceptableAlternatives.map((a) => ({
      articles: formatArticleRefs(a.articles),
      reasoning: a.reasoning,
    })),
  };
}
