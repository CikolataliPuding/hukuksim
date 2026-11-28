import type {
  Criterion,
  Line,
  OptionType,
  Scene,
  Step,
  Trial,
} from "@/lib/cases/schema";

/**
 * SEÇENEKLİ DURUŞMA MOTORU — saf fonksiyonlar, yapay zekâ yok.
 *
 * Akış: start → (choose | presentEvidence) → proceed → … → sceneId === null (hüküm).
 * Bir cevaptan sonra `awaitingProceed` true olur; arayüz tepkiyi gösterir, öğrenci
 * "Devam"a basınca proceed çağrılır. Sahne bitince önce (varsa) açılan gizli sahneye,
 * yoksa scene.next'e gidilir.
 */

export const CRITERION_LABELS: Record<Criterion, string> = {
  nitelendirme: "Nitelendirme",
  delil: "Delil kullanımı",
  gerekce: "Gerekçe",
};

/** CLAUDE.md'deki ağırlıklar (teyit bekliyor). Ceza hesabı (20) atölyede ölçülür. */
export const CRITERION_WEIGHTS: Record<Criterion, number> = {
  nitelendirme: 30,
  delil: 25,
  gerekce: 25,
};

export const OPTION_TYPE_LABELS: Record<OptionType, string> = {
  dogru: "Doğru",
  kismen: "Kısmen doğru",
  tuzak: "Tuzak",
  usule_aykiri: "Usule aykırı",
};

export const FIXED_SPEAKERS = ["savci", "mudafi", "hakim"] as const;

export type Answer =
  | { sceneId: string; stepIndex: number; kind: "choice"; optionId: string }
  | { sceneId: string; stepIndex: number; kind: "evidence"; evidenceId: string; correct: boolean };

export type LogEntry =
  | { kind: "scene"; sceneId: string; title: string; goal: string }
  | { kind: "line"; line: Line; byStudent: boolean };

export interface PlayState {
  /** null → duruşma bitti, hüküm ekranı */
  sceneId: string | null;
  stepIndex: number;
  awaitingProceed: boolean;
  pendingUnlock: string | null;
  answers: Answer[];
  visited: string[];
  log: LogEntry[];
}

export function getScene(trial: Trial, id: string): Scene {
  const s = trial.scenes.find((x) => x.id === id);
  if (!s) throw new Error(`Bilinmeyen sahne: ${id}`);
  return s;
}

export function currentStep(trial: Trial, state: PlayState): Step | null {
  if (!state.sceneId || state.awaitingProceed) return null;
  return getScene(trial, state.sceneId).steps[state.stepIndex] ?? null;
}

function enterScene(trial: Trial, state: PlayState, id: string | null): PlayState {
  if (id === null) return { ...state, sceneId: null, stepIndex: 0, awaitingProceed: false };
  const scene = getScene(trial, id);
  return {
    ...state,
    sceneId: id,
    stepIndex: 0,
    awaitingProceed: false,
    pendingUnlock: null,
    visited: [...state.visited, id],
    log: [
      ...state.log,
      { kind: "scene", sceneId: id, title: scene.title, goal: scene.goal },
      ...scene.intro.map((line) => ({ kind: "line" as const, line, byStudent: false })),
    ],
  };
}

export function start(trial: Trial): PlayState {
  return enterScene(
    trial,
    {
      sceneId: null,
      stepIndex: 0,
      awaitingProceed: false,
      pendingUnlock: null,
      answers: [],
      visited: [],
      log: [],
    },
    trial.scenes[0].id,
  );
}

export function choose(trial: Trial, state: PlayState, optionId: string): PlayState {
  const step = currentStep(trial, state);
  if (!step || step.kind !== "choice") throw new Error("Şu an seçim yapılamaz");
  const option = step.options.find((o) => o.id === optionId);
  if (!option) throw new Error(`Bilinmeyen seçenek: ${optionId}`);
  return {
    ...state,
    awaitingProceed: true,
    pendingUnlock: option.unlocksScene ?? state.pendingUnlock,
    answers: [
      ...state.answers,
      { sceneId: state.sceneId!, stepIndex: state.stepIndex, kind: "choice", optionId },
    ],
    log: [
      ...state.log,
      { kind: "line", line: { speaker: trial.role, text: option.text }, byStudent: true },
      ...option.response.map((line) => ({ kind: "line" as const, line, byStudent: false })),
    ],
  };
}

export function presentEvidence(trial: Trial, state: PlayState, evidenceId: string): PlayState {
  const step = currentStep(trial, state);
  if (!step || step.kind !== "evidence") throw new Error("Şu an delil sunulamaz");
  const correct = step.correctEvidence.includes(evidenceId);
  return {
    ...state,
    awaitingProceed: true,
    answers: [
      ...state.answers,
      { sceneId: state.sceneId!, stepIndex: state.stepIndex, kind: "evidence", evidenceId, correct },
    ],
    log: [
      ...state.log,
      {
        kind: "line",
        line: { speaker: trial.role, text: `${evidenceId} numaralı delili sunuyorum.` },
        byStudent: true,
      },
      ...(correct ? step.onCorrect : step.onWrong).map((line) => ({
        kind: "line" as const,
        line,
        byStudent: false,
      })),
    ],
  };
}

/** Bir sonraki adıma ya da sahneye geçer. Delil adımında karşı tarafın iddiası log'a yazılır. */
export function proceed(trial: Trial, state: PlayState): PlayState {
  if (!state.sceneId) return state;
  const scene = getScene(trial, state.sceneId);
  let next: PlayState;
  if (state.awaitingProceed && state.stepIndex + 1 < scene.steps.length) {
    next = { ...state, stepIndex: state.stepIndex + 1, awaitingProceed: false };
  } else if (state.awaitingProceed) {
    next = enterScene(trial, state, state.pendingUnlock ?? scene.next);
  } else {
    return state;
  }
  return withClaim(trial, next);
}

/** Delil adımına girildiğinde iddiayı log'a ekler (bir kez). */
function withClaim(trial: Trial, state: PlayState): PlayState {
  const step = currentStep(trial, state);
  if (step?.kind !== "evidence") return state;
  return {
    ...state,
    log: [...state.log, { kind: "line", line: step.claim, byStudent: false }],
  };
}

/** start + ilk adım delil ise iddiayı ekler. Arayüz bunu kullanır. */
export function begin(trial: Trial): PlayState {
  return withClaim(trial, start(trial));
}

/* ------------------------------------------------------------------ */
/* Son cevabın sonucu (anında geri bildirim ve hâkim tepkisi için)     */
/* ------------------------------------------------------------------ */

export interface AnswerOutcome {
  type: OptionType | "dogru_delil" | "yanlis_delil";
  /** Seçenek geri bildirimi ya da delil adımının açıklaması */
  feedback: string;
}

export function lastOutcome(trial: Trial, state: PlayState): AnswerOutcome | null {
  const a = state.answers.at(-1);
  if (!a) return null;
  const step = getScene(trial, a.sceneId).steps[a.stepIndex];
  if (a.kind === "choice" && step.kind === "choice") {
    const o = step.options.find((x) => x.id === a.optionId)!;
    return { type: o.type, feedback: o.feedback };
  }
  if (a.kind === "evidence" && step.kind === "evidence") {
    return { type: a.correct ? "dogru_delil" : "yanlis_delil", feedback: step.explanation };
  }
  return null;
}

/** Hâkimin yüzü: son cevaba göre kısa tepki. Puanı doğrudan göstermeden gidişatı hissettirir. */
export const JUDGE_REACTION: Record<AnswerOutcome["type"], { face: string; text: string }> = {
  dogru: { face: "🙂", text: "Devam edin." },
  dogru_delil: { face: "🙂", text: "Delil iddiaya cevap veriyor." },
  kismen: { face: "😐", text: "Gerekçeniz eksik kalıyor." },
  tuzak: { face: "🤨", text: "Bundan emin misiniz?" },
  yanlis_delil: { face: "😐", text: "Bu delil iddiaya cevap vermiyor." },
  usule_aykiri: { face: "😠", text: "Bu iddia dosyada nerede?" },
};

/* ------------------------------------------------------------------ */
/* Seçenek sırası                                                      */
/* ------------------------------------------------------------------ */

/** FNV-1a — küçük, deterministik dize özeti. */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Seçenekleri gösterim için karıştırır. JSON'da doğru cevap hep ilk yazılsa da
 * öğrenci onu konumundan tanıyamasın diye. Aynı anahtar → aynı sıra (sunucu ve
 * istemci aynı HTML'i üretir); "Tekrar oyna" anahtarı değiştirip yeni sıra verir.
 */
export function orderOptions<T extends { id: string }>(options: T[], key: string): T[] {
  return [...options].sort((a, b) => hash(`${key}/${a.id}`) - hash(`${key}/${b.id}`));
}

/* ------------------------------------------------------------------ */
/* Puanlama                                                            */
/* ------------------------------------------------------------------ */

export interface Mistake {
  sceneTitle: string;
  prompt: string;
  answer: string;
  type: OptionType | "yanlis_delil";
  feedback: string;
}

export interface ScoreResult {
  byCriterion: Record<Criterion, { earned: number; max: number }>;
  /** 0–100, ağırlıklı; negatif ölçüt puanı 0'a çekilir */
  total: number;
  mistakes: Mistake[];
}

export function score(trial: Trial, state: PlayState): ScoreResult {
  const byCriterion = {
    nitelendirme: { earned: 0, max: 0 },
    delil: { earned: 0, max: 0 },
    gerekce: { earned: 0, max: 0 },
  } satisfies ScoreResult["byCriterion"];
  const mistakes: Mistake[] = [];

  for (const a of state.answers) {
    const scene = getScene(trial, a.sceneId);
    const step = scene.steps[a.stepIndex];
    if (a.kind === "choice" && step.kind === "choice") {
      const opt = step.options.find((o) => o.id === a.optionId)!;
      const best = Math.max(...step.options.map((o) => o.points));
      // Ölçüt, en iyi seçeneğin ölçütüne göre sayılır; seçilen seçeneğin puanı oraya yazılır.
      const crit = step.options.find((o) => o.points === best)!.criterion;
      byCriterion[crit].max += best;
      byCriterion[crit].earned += opt.points;
      if (opt.type !== "dogru") {
        mistakes.push({
          sceneTitle: scene.title,
          prompt: step.prompt,
          answer: opt.text,
          type: opt.type,
          feedback: opt.feedback,
        });
      }
    } else if (a.kind === "evidence" && step.kind === "evidence") {
      byCriterion.delil.max += step.points;
      if (a.correct) byCriterion.delil.earned += step.points;
      else
        mistakes.push({
          sceneTitle: scene.title,
          prompt: step.claim.text,
          answer: `${a.evidenceId} sunuldu (beklenen: ${step.correctEvidence.join(" veya ")})`,
          type: "yanlis_delil",
          feedback: step.explanation,
        });
    }
  }

  let weighted = 0;
  let weights = 0;
  for (const c of Object.keys(byCriterion) as Criterion[]) {
    const { earned, max } = byCriterion[c];
    if (max === 0) continue;
    weighted += CRITERION_WEIGHTS[c] * Math.max(0, earned / max);
    weights += CRITERION_WEIGHTS[c];
  }
  return { byCriterion, total: weights ? Math.round((weighted / weights) * 100) : 0, mistakes };
}

/* ------------------------------------------------------------------ */
/* Senaryo doğrulama (testler ve build kullanır)                       */
/* ------------------------------------------------------------------ */

export function validateTrial(
  trial: Trial,
  ctx: { evidenceIds: string[]; characterIds: string[] },
): string[] {
  const errors: string[] = [];
  const ids = trial.scenes.map((s) => s.id);
  const idSet = new Set(ids);
  if (idSet.size !== ids.length) errors.push("Sahne id'leri benzersiz değil");
  const speakers = new Set<string>([...FIXED_SPEAKERS, ...ctx.characterIds]);
  const checkLine = (where: string, l: Line) => {
    if (!speakers.has(l.speaker)) errors.push(`${where}: bilinmeyen konuşmacı "${l.speaker}"`);
  };

  const edges = new Map<string, string[]>();
  for (const s of trial.scenes) {
    const out: string[] = [];
    if (s.next !== null) {
      if (!idSet.has(s.next)) errors.push(`${s.id}: next geçersiz (${s.next})`);
      else out.push(s.next);
    }
    s.intro.forEach((l) => checkLine(`${s.id}/intro`, l));
    s.steps.forEach((step, i) => {
      const where = `${s.id}/adım ${i + 1}`;
      if (step.kind === "choice") {
        const optIds = step.options.map((o) => o.id);
        if (new Set(optIds).size !== optIds.length) errors.push(`${where}: seçenek id'leri tekrar ediyor`);
        if (!step.options.some((o) => o.type === "dogru")) errors.push(`${where}: doğru seçenek yok`);
        for (const o of step.options) {
          o.response.forEach((l) => checkLine(`${where}/${o.id}`, l));
          if (o.type === "usule_aykiri" && o.points >= 0)
            errors.push(`${where}/${o.id}: usule aykırı seçenek eksi puan olmalı`);
          if (o.type === "tuzak" && o.points !== 0) errors.push(`${where}/${o.id}: tuzak 0 puan olmalı`);
          if (o.unlocksScene) {
            if (!idSet.has(o.unlocksScene)) {
              errors.push(`${where}/${o.id}: unlocksScene geçersiz (${o.unlocksScene})`);
            } else {
              out.push(o.unlocksScene);
              const target = trial.scenes.find((x) => x.id === o.unlocksScene)!;
              if (target.next !== s.next)
                errors.push(`${o.unlocksScene}: açılan sahne ana hatta (${s.next}) geri dönmüyor`);
            }
          }
        }
      } else {
        checkLine(`${where}/iddia`, step.claim);
        [...step.onCorrect, ...step.onWrong].forEach((l) => checkLine(where, l));
        for (const e of step.correctEvidence)
          if (!ctx.evidenceIds.includes(e)) errors.push(`${where}: delil yok (${e})`);
      }
    });
    edges.set(s.id, out);
  }

  // Ulaşılabilirlik + döngü yok (her yol hükme ulaşır).
  const reached = new Set<string>();
  const onPath = new Set<string>();
  const dfs = (id: string) => {
    if (onPath.has(id)) {
      errors.push(`Döngü var: ${id}`);
      return;
    }
    if (reached.has(id)) return;
    reached.add(id);
    onPath.add(id);
    for (const n of edges.get(id) ?? []) dfs(n);
    onPath.delete(id);
  };
  if (trial.scenes[0]) dfs(trial.scenes[0].id);
  for (const id of ids) if (!reached.has(id)) errors.push(`Ulaşılamayan sahne: ${id}`);
  if (!trial.scenes.some((s) => s.next === null)) errors.push("Hükme giden sahne yok");

  return errors;
}
