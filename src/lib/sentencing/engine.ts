import type { PenaltyKind, Sentencing, SentencingStep } from "@/lib/cases/schema";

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

/** Yalnızca süreli ceza ve kesirli adımlar (ceza şeridi bunu kullanır). Müebbet için calculatePenalty. */
export function calculate(baseDays: number, steps: SentencingStep[]) {
  const trace: TraceRow[] = [];
  let current = baseDays;
  for (const step of steps) {
    if (!step.fraction) throw new Error(`"${STEP_LABELS[step.kind]}" adımında oran yok`);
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
      !sameFraction(e.fraction, s.fraction)
    ) {
      feedback.push(
        `Adım ${i + 1} (${STEP_LABELS[s.kind]}): oran veya yön farklı. Beklenen ${e.direction === "artir" ? "artırım" : "indirim"} ${e.fraction ? `${e.fraction[0]}/${e.fraction[1]}` : "dönüşüm"}.`,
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

function sameFraction(a?: [number, number], b?: [number, number]): boolean {
  if (!a || !b) return a === b;
  return a[0] * b[1] === b[0] * a[1];
}

/* ------------------------------------------------------------------ */
/* Müebbet ve ağırlaştırılmış müebbet                                  */
/* ------------------------------------------------------------------ */

/**
 * ⚠️ HUKUKÇU TEYİDİ GEREKLİ — aralıklar ve sabit süreler kanun metninden teyit edilmeli.
 * Müebbet cezalarda kesirle artırım/indirim yapılmaz; ceza aşağıdaki kurallara göre dönüşür.
 */
export type Penalty = { kind: "sureli"; days: number } | { kind: "muebbet" } | { kind: "agirlastirilmis_muebbet" };

type Conversion = { to: Penalty } | { rangeYears: [number, number] };
export interface LifeRule {
  /** Maddenin başı, ör. "29" ya da "31/2" */
  article: string;
  agirlastirilmis_muebbet: Conversion;
  muebbet: Conversion;
}

const yrs = (n: number): Penalty => ({ kind: "sureli", days: n * DAYS_PER_YEAR });

export const LIFE_RULES: Partial<Record<SentencingStep["kind"], LifeRule[]>> = {
  haksiz_tahrik: [{ article: "29", agirlastirilmis_muebbet: { rangeYears: [18, 24] }, muebbet: { rangeYears: [12, 18] } }],
  tesebbus: [{ article: "35", agirlastirilmis_muebbet: { rangeYears: [13, 20] }, muebbet: { rangeYears: [9, 15] } }],
  istirak: [{ article: "39", agirlastirilmis_muebbet: { rangeYears: [15, 20] }, muebbet: { rangeYears: [10, 15] } }],
  yas_kucuklugu: [
    { article: "31/2", agirlastirilmis_muebbet: { rangeYears: [12, 15] }, muebbet: { rangeYears: [9, 11] } },
    { article: "31/3", agirlastirilmis_muebbet: { rangeYears: [18, 24] }, muebbet: { rangeYears: [12, 15] } },
  ],
  akil_hastaligi: [{ article: "32", agirlastirilmis_muebbet: { to: yrs(25) }, muebbet: { to: yrs(20) } }],
  takdiri_indirim: [{ article: "62", agirlastirilmis_muebbet: { to: { kind: "muebbet" } }, muebbet: { to: yrs(25) } }],
};

/** TCK 61/7: geçici süreli hapis cezası 30 yılı geçemez (TASLAK — teyit edilecek). */
export const MAX_TEMPORARY_DAYS = 30 * DAYS_PER_YEAR;

export const PENALTY_LABELS: Record<PenaltyKind, string> = {
  sureli: "Süreli hapis",
  muebbet: "Müebbet hapis",
  agirlastirilmis_muebbet: "Ağırlaştırılmış müebbet hapis",
};

export function formatPenalty(p: Penalty): string {
  return p.kind === "sureli" ? formatDuration(p.days) : PENALTY_LABELS[p.kind];
}

export function findLifeRule(step: Pick<SentencingStep, "kind" | "article">): LifeRule | undefined {
  const rules = LIFE_RULES[step.kind] ?? [];
  const art = step.article.replace(/^(TCK|m\.)\s*/i, "");
  return rules.find((r) => art === r.article || art.startsWith(r.article + "/") || art.startsWith(r.article + "-"));
}

export interface PenaltyTraceRow {
  step: SentencingStep;
  before: Penalty;
  after: Penalty;
  /** Müebbetten dönüşümde kanundaki aralık (yıl) */
  rangeYears?: [number, number];
}

export interface PenaltyResult {
  base: Penalty;
  final: Penalty;
  trace: PenaltyTraceRow[];
  orderErrors: OrderError[];
  /** Kurala aykırı adımlar (müebbette kesir, aralık dışı süre, eksik oran…) */
  errors: { index: number; message: string }[];
  /** 61/7 üst sınırı uygulandı mı */
  capped: boolean;
}

/** Bir adımı uygular. Süreli cezada kesir, müebbette dönüşüm kuralı. */
export function applyStep(
  p: Penalty,
  step: SentencingStep,
): { after: Penalty; rangeYears?: [number, number]; error?: string } {
  if (p.kind === "sureli") {
    if (!step.fraction) return { after: p, error: `"${STEP_LABELS[step.kind]}" adımında oran (kesir) yok.` };
    return { after: { kind: "sureli", days: applyFraction(p.days, step.direction, step.fraction) } };
  }
  const rule = findLifeRule(step);
  if (!rule) {
    return {
      after: p,
      error: `${PENALTY_LABELS[p.kind]} cezasında "${STEP_LABELS[step.kind]}" (m.${step.article}) için kesirli artırım/indirim yapılmaz; bu adım için dönüşüm kuralı tanımlı değil.`,
    };
  }
  const conv = rule[p.kind];
  if ("to" in conv) return { after: conv.to };
  const [lo, hi] = conv.rangeYears;
  if (step.chosenDays === undefined)
    return { after: p, rangeYears: conv.rangeYears, error: `m.${step.article}: ${lo}–${hi} yıl arasında bir süre seçilmeli.` };
  if (step.chosenDays < lo * DAYS_PER_YEAR || step.chosenDays > hi * DAYS_PER_YEAR)
    return {
      after: p,
      rangeYears: conv.rangeYears,
      error: `m.${step.article}: seçilen ${formatDuration(step.chosenDays)}, kanundaki ${lo}–${hi} yıl aralığının dışında.`,
    };
  return { after: { kind: "sureli", days: step.chosenDays }, rangeYears: conv.rangeYears };
}

export function basePenalty(s: Pick<Sentencing, "base" | "baseDays">): Penalty {
  if (s.base === "sureli") return { kind: "sureli", days: s.baseDays ?? 0 };
  return { kind: s.base };
}

/** Bir suçun tam hesabı: temel ceza (süreli ya da müebbet) + m.61 sırasıyla adımlar. */
export function calculatePenalty(s: Pick<Sentencing, "base" | "baseDays" | "steps">): PenaltyResult {
  const base = basePenalty(s);
  const trace: PenaltyTraceRow[] = [];
  const errors: PenaltyResult["errors"] = [];
  let current = base;
  s.steps.forEach((step, index) => {
    const r = applyStep(current, step);
    if (r.error) errors.push({ index, message: r.error });
    trace.push({ step, before: current, after: r.after, rangeYears: r.rangeYears });
    current = r.after;
  });
  let capped = false;
  if (current.kind === "sureli" && current.days > MAX_TEMPORARY_DAYS) {
    current = { kind: "sureli", days: MAX_TEMPORARY_DAYS };
    capped = true;
  }
  return { base, final: current, trace, orderErrors: validateOrder(s.steps), errors, capped };
}

/** Vakadaki bütün suçlar: tek suç ya da gerçek içtima. */
export function caseCounts(c: { sentencing?: Sentencing; sentencingCounts?: Sentencing[] }): Sentencing[] {
  if (c.sentencingCounts?.length) return c.sentencingCounts;
  return c.sentencing ? [c.sentencing] : [];
}

export interface CountSummary {
  label: string;
  text: string;
  base: string;
  capped: boolean;
  rows: { label: string; after: string }[];
}

/** Hüküm ekranı için okunur özet (her suç bir kayıt). */
export function describeCounts(counts: Sentencing[]): CountSummary[] {
  return counts.map((s, i) => {
    const r = calculatePenalty(s);
    return {
      label: s.label ?? (counts.length > 1 ? `${i + 1}. suç` : "Ceza"),
      text: formatPenalty(r.final),
      base: formatPenalty(r.base),
      capped: r.capped,
      rows: r.trace.map((t) => ({
        label: `${STEP_LABELS[t.step.kind]} (m.${t.step.article}) ${
          t.before.kind !== "sureli"
            ? t.rangeYears
              ? `dönüşüm ${t.rangeYears[0]}–${t.rangeYears[1]} yıl`
              : "dönüşüm"
            : `${t.step.direction === "artir" ? "+" : "−"}${t.step.fraction?.[0]}/${t.step.fraction?.[1]}`
        }`,
        after: formatPenalty(t.after),
      })),
    };
  });
}

/** Ceza şeridi (atölye) şimdilik tek suçlu, süreli ve yalnızca kesirli adımlı vakaları destekler. */
export function isWorkshopCase(c: { sentencing?: Sentencing; sentencingCounts?: Sentencing[] }): boolean {
  const s = c.sentencing;
  return !c.sentencingCounts?.length && !!s && s.base === "sureli" && s.baseDays !== undefined && s.steps.every((x) => !!x.fraction);
}
