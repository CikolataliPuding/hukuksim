import { WIZARD_STEP_KEYS, type Wizard, type WizardStep, type WizardStepKey } from "@/lib/cases/schema";

/**
 * NİTELENDİRME SİHİRBAZI — saf fonksiyonlar.
 *
 * Ceza hukukundaki düşünme sırası: fiil → manevi unsur (kast/taksir) → hukuka uygunluk →
 * kusur → suç tipi. Her adımda öğrenci bir seçenek seçer ve onu bir delille gerekçelendirir.
 * Puan: seçenek %70, gerekçe delili %30 (TASLAK — eğitimci teyidi).
 */

export const WIZARD_STEPS: { key: WizardStepKey; title: string; hint: string }[] = [
  { key: "fiil", title: "Fiil", hint: "Değerlendirilecek hareket hangisi? Kim, ne yaptı?" },
  { key: "manevi", title: "Kast / taksir", hint: "Fail sonucu istedi mi, öngördü mü, dikkatsiz mi davrandı? (TCK 21, 22)" },
  { key: "hukukaUygunluk", title: "Hukuka uygunluk", hint: "Meşru savunma, zorunluluk hâli gibi bir neden var mı? (TCK 25)" },
  { key: "kusur", title: "Kusur", hint: "Yaş küçüklüğü, akıl hastalığı, haksız tahrik gibi kusuru etkileyen bir hâl var mı?" },
  { key: "sucTipi", title: "Suç tipi", hint: "Sonuçta hangi suç ve hangi madde(ler)?" },
];

export const OPTION_WEIGHT = 0.7;
export const EVIDENCE_WEIGHT = 0.3;

export interface StepResult {
  key: WizardStepKey;
  optionIndex: number;
  evidenceIds: string[];
  optionCorrect: boolean;
  /** Seçilen delillerden en az biri kabul edilen gerekçeler arasında mı */
  evidenceOk: boolean;
  feedback: string;
  explanation: string;
  acceptedEvidence: string[];
}

export function checkStep(
  key: WizardStepKey,
  step: WizardStep,
  optionIndex: number,
  evidenceIds: string[],
): StepResult {
  const option = step.options[optionIndex];
  if (!option) throw new Error(`Geçersiz seçenek: ${optionIndex}`);
  return {
    key,
    optionIndex,
    evidenceIds,
    optionCorrect: option.correct,
    evidenceOk: evidenceIds.some((id) => step.evidence.includes(id)),
    feedback: option.feedback,
    explanation: step.explanation,
    acceptedEvidence: step.evidence,
  };
}

export function stepScore(r: StepResult): number {
  return (r.optionCorrect ? OPTION_WEIGHT : 0) + (r.evidenceOk ? EVIDENCE_WEIGHT : 0);
}

/** 0–100 */
export function wizardScore(results: StepResult[]): number {
  if (results.length === 0) return 0;
  const sum = results.reduce((a, r) => a + stepScore(r), 0);
  return Math.round((sum / WIZARD_STEP_KEYS.length) * 100);
}

/** Veri doğrulama: testler kullanır. */
export function validateWizard(w: Wizard, evidenceIds: string[]): string[] {
  const errors: string[] = [];
  for (const key of WIZARD_STEP_KEYS) {
    const step = w[key];
    if (!step.options.some((o) => o.correct)) errors.push(`${key}: doğru seçenek yok`);
    for (const e of step.evidence) if (!evidenceIds.includes(e)) errors.push(`${key}: delil yok (${e})`);
    const L = step.options.map((o) => o.text.length);
    if (Math.max(...L) / Math.min(...L) > 1.6) errors.push(`${key}: seçenek uzunlukları çok farklı`);
  }
  return errors;
}
