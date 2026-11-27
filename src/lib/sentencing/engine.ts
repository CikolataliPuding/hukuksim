import type { SentencingStep } from "@/lib/cases/schema";

/**
 * KURAL MOTORU — ceza hesaplama.
 *
 * Bu dosya yapay zekâ kullanmaz; aynı girdiye her zaman aynı sonucu verir.
 *
 * ⚠️ HUKUKÇU TEYİDİ GEREKLİ:
 *  - Uygulama sırası (STEP_ORDER) TCK m.61'e göre yazıldı, metinle karşılaştırılmalı.
 *  - Süre birimi: 1 ay = 30 gün, 1 yıl = 12 ay varsayıldı.
 *  - Gün kesirleri sonuçtan atılıyor (aşağı yuvarlama).
 */

export const DAYS_PER_MONTH = 30;
export const MONTHS_PER_YEAR = 12;
export const DAYS_PER_YEAR = DAYS_PER_MONTH * MONTHS_PER_YEAR;

/** TCK m.61 uygulama sırası (teyit edilecek). */
export const STEP_ORDER: SentencingStep["kind"][] = [
  "nitelikli_artirim",
  "nitelikli_indirim",
  "tesebbus",
  "istirak",
  "zincirleme",
  "haksiz_tahrik",
  "yas_kucuklugu",
  "akil_hastaligi",
  "takdiri_indirim",
];

export const STEP_LABELS: Record<SentencingStep["kind"], string> = {
  nitelikli_artirim: "Nitelikli hal (artırım)",
  nitelikli_indirim: "Nitelikli hal (indirim)",
  tesebbus: "Teşebbüs",
  istirak: "İştirak",
  zincirleme: "Zincirleme suç",
  haksiz_tahrik: "Haksız tahrik",
  yas_kucuklugu: "Yaş küçüklüğü",
  akil_hastaligi: "Akıl hastalığı",
  takdiri_indirim: "Takdiri indirim",
};

export interface Duration {
  years: number;
  months: number;
  days: number;
}

export function toDays(d: Duration): number {
  return d.years * DAYS_PER_YEAR + d.months * DAYS_PER_MONTH + d.days;
}

export function fromDays(total: number): Duration {
  const years = Math.floor(total / DAYS_PER_YEAR);
  const rest = total - years * DAYS_PER_YEAR;
  const months = Math.floor(rest / DAYS_PER_MONTH);
  return { years, months, days: rest - months * DAYS_PER_MONTH };
}

export function formatDuration(totalDays: number): string {
  const { years, months, days } = fromDays(totalDays);
  const parts: string[] = [];
  if (years) parts.push(`${years} yıl`);
  if (months) parts.push(`${months} ay`);
  if (days) parts.push(`${days} gün`);
  return parts.length ? parts.join(" ") : "0 gün";
}

/** Kesirli artırım/indirim. Tam sayı aritmetiği kullanır, gün kesirleri atılır. */
export function applyFraction(
  days: number,
  direction: "artir" | "indir",
  [num, den]: [number, number],
): number {
  if (num <= 0 || den <= 0) throw new Error("Oran pozitif olmalı");
  const sign = direction === "artir" ? 1 : -1;
  const result = Math.floor((days * den + sign * days * num) / den);
  return Math.max(result, 0);
}

export interface TraceRow {
  step: SentencingStep;
  before: number;
  after: number;
}

export interface OrderError {
  index: number;
  message: string;
}

/** Adımların m.61 sırasına uygun olup olmadığını kontrol eder. */
export function validateOrder(steps: Pick<SentencingStep, "kind">[]): OrderError[] {
  const errors: OrderError[] = [];
  let lastRank = -1;
  steps.forEach((s, index) => {
    const rank = STEP_ORDER.indexOf(s.kind);
    if (rank < lastRank) {
      errors.push({
        index,
        message: `"${STEP_LABELS[s.kind]}" adımı daha önce uygulanmalıydı (TCK m.61 sırası).`,
      });
    } else {
      lastRank = rank;
    }
  });
  return errors;
}

export function calculate(baseDays: number, steps: SentencingStep[]) {
  const trace: TraceRow[] = [];
  let current = baseDays;
  for (const step of steps) {
    const after = applyFraction(current, step.direction, step.fraction);
    trace.push({ step, before: current, after });
    current = after;
  }
  return { baseDays, finalDays: current, trace, orderErrors: validateOrder(steps) };
}

export interface StudentCheck {
  correct: boolean;
  expectedFinalDays: number;
  studentFinalDays: number;
  firstMistakeIndex: number | null;
  feedback: string[];
}

/** Öğrencinin hesaplamasını vakadaki doğru hesaplamayla adım adım karşılaştırır. */
export function checkStudent(
  expected: { baseDays: number; steps: SentencingStep[] },
  student: { baseDays: number; steps: SentencingStep[] },
): StudentCheck {
  const exp = calculate(expected.baseDays, expected.steps);
  const stu = calculate(student.baseDays, student.steps);
  const feedback: string[] = [];
  let firstMistakeIndex: number | null = null;

  if (student.baseDays !== expected.baseDays) {
    feedback.push(
      `Temel ceza farklı: ${formatDuration(student.baseDays)} yazdınız, beklenen ${formatDuration(expected.baseDays)}.`,
    );
    firstMistakeIndex = -1;
  }
  for (const e of stu.orderErrors) feedback.push(`Adım ${e.index + 1}: ${e.message}`);

  const mark = (i: number) => {
    if (firstMistakeIndex === null || i < firstMistakeIndex) firstMistakeIndex = i;
  };
  for (const e of stu.orderErrors) mark(e.index);

  // Adımlar türüne göre eşleştirilir; böylece tek bir eksik adım sonraki her adımı "yanlış" göstermez.
  student.steps.forEach((s, i) => {
    const e = expected.steps.find((x) => x.kind === s.kind);
    if (!e) {
      feedback.push(`Adım ${i + 1}: "${STEP_LABELS[s.kind]}" bu vakada uygulanmamalı.`);
      mark(i);
    } else if (
      e.direction !== s.direction ||
      e.fraction[0] * s.fraction[1] !== s.fraction[0] * e.fraction[1]
    ) {
      feedback.push(
        `Adım ${i + 1} (${STEP_LABELS[s.kind]}): oran veya yön farklı. Beklenen ${e.direction === "artir" ? "artırım" : "indirim"} ${e.fraction[0]}/${e.fraction[1]}.`,
      );
      mark(i);
    }
  });
  for (const e of expected.steps) {
    if (!student.steps.some((s) => s.kind === e.kind)) {
      feedback.push(`Eksik adım: "${STEP_LABELS[e.kind]}" (m.${e.article}).`);
      mark(student.steps.length);
    }
  }

  return {
    correct: feedback.length === 0 && exp.finalDays === stu.finalDays,
    expectedFinalDays: exp.finalDays,
    studentFinalDays: stu.finalDays,
    firstMistakeIndex,
    feedback,
  };
}
