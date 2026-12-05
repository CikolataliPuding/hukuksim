/**
 * Duruşma aşamaları — oyun yöneticisinin durum makinesi.
 * Sıra ve adlandırmalar hukukçu tarafından teyit edilecek.
 */

/** Yapay zekâlı serbest duruşmadaki öğrenci rolleri */
export type StudentRole = "savci" | "mudafi";

/** Seçenekli duruşmada oynanabilen roller (hâkim yalnızca seçenekli duruşmada) */
export const HEARING_ROLES = ["savci", "mudafi", "hakim"] as const;
export type HearingRole = (typeof HEARING_ROLES)[number];

export type PhaseId = "iddianame" | "sorgu" | "delil" | "mutalaa" | "savunma" | "hukum";

export interface Phase {
  id: PhaseId;
  title: string;
  /** Öğrenciye gösterilen hedef */
  goal: string;
  /** Bu aşamada öğrenci kime hitap edebilir? */
  addressees: "karakterler" | "karsi_taraf" | "yok";
}

export const PHASES: Phase[] = [
  {
    id: "iddianame",
    title: "İddianame özeti",
    goal: "Olayı ve sevk maddelerini okuyun. Hazır olduğunuzda sonraki aşamaya geçin.",
    addressees: "yok",
  },
  {
    id: "sorgu",
    title: "Sorgu ve tanık dinleme",
    goal: "Sanığa, katılana ve tanıklara soru sorarak kast ve tahrik konusunda bilgi toplayın.",
    addressees: "karakterler",
  },
  {
    id: "delil",
    title: "Delil tartışması",
    goal: "Delil dosyasından delil sunun ve karşı tarafın yorumlarına cevap verin.",
    addressees: "karsi_taraf",
  },
  {
    id: "mutalaa",
    title: "Esas hakkında mütalaa",
    goal: "Savcı suç vasfını ve talep ettiği cezayı açıklar.",
    addressees: "karsi_taraf",
  },
  {
    id: "savunma",
    title: "Savunma",
    goal: "Müdafi mütalaaya karşı savunmasını sunar.",
    addressees: "karsi_taraf",
  },
  {
    id: "hukum",
    title: "Hüküm",
    goal: "Hâkim kararını ve gerekçesini açıklar, performansınız puanlanır.",
    addressees: "yok",
  },
];

export function nextPhase(id: PhaseId): PhaseId | null {
  const i = PHASES.findIndex((p) => p.id === id);
  return PHASES[i + 1]?.id ?? null;
}

export function getPhase(id: PhaseId): Phase {
  const p = PHASES.find((x) => x.id === id);
  if (!p) throw new Error(`Bilinmeyen aşama: ${id}`);
  return p;
}

export const opponentOf = (role: StudentRole): StudentRole =>
  role === "savci" ? "mudafi" : "savci";

export const ROLE_LABELS: Record<HearingRole, string> = { savci: "Savcı", mudafi: "Müdafi", hakim: "Hâkim" };
export const ROLE_ICONS: Record<HearingRole, string> = { savci: "⚖️", mudafi: "🛡️", hakim: "🏛️" };

export type Emotion = "sakin" | "sinirli" | "saskin" | "gergin" | "uzgun";

export interface TrialMessage {
  from: "ogrenci" | "ai";
  /** Konuşan: karakter id'si, "savci", "mudafi" veya "hakim" */
  speaker: string;
  text: string;
  emotion?: Emotion;
  citedEvidence?: string[];
}
