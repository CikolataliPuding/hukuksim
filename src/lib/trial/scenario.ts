import type {
  Criterion,
  Demeanor,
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

/** Sanığın tutumu: karnede ve geri bildirimde gösterilir. TASLAK — hukukçu teyidi. */
export const DEMEANOR_INFO: Record<Demeanor, { label: string; note: string }> = {
  pisman: {
    label: "Samimi pişman",
    note: "Fiilden sonraki ve yargılama sürecindeki davranış (TCK 62/2) lehe değerlendirilebilir. Pişmanlık, belirli suçlardaki etkin pişmanlık kurumundan farklıdır.",
  },
  susar: {
    label: "Susma hakkını kullanan",
    note: "Susma hakkı (CMK 147) sanığın aleyhine yorumlanamaz; takdiri indirim başka olgulara dayanılarak tartışılır.",
  },
  inkar: {
    label: "İnkâr eden",
    note: "İnkâr bir savunma hakkıdır; ispat yükü iddia makamındadır. İnkâr tek başına indirimi reddetme gerekçesi olmamalıdır (TASLAK).",
  },
  magduru_suclar: {
    label: "Mağduru suçlayan",
    note: "Yeni bir olguya dayanmayan suçlama haksız tahrik oluşturmaz; yargılama sürecindeki bu tutum takdirde değerlendirilebilir (TASLAK).",
  },
  yalan: {
    label: "Delille çelişen anlatım",
    note: "Sanığın gerçeğe aykırı anlatımı kendi başına suç değildir, ama delille çürütülür ve inandırıcılığı etkiler. Müdafi bu anlatımı benimseyemez (TASLAK).",
  },
};

/** Bir replik ya da adım bu tutumda geçerli mi? (variants yoksa her zaman) */
export function inDemeanor(item: { variants?: Demeanor[] }, d: Demeanor | null): boolean {
  return !item.variants || (d !== null && item.variants.includes(d));
}

/** Oynayış için tutum seçer: aynı anahtar → aynı tutum (sunucu ve istemci aynı HTML'i üretir). */
export function pickDemeanor(trial: Trial, key: string): Demeanor | null {
  const list = trial.demeanors;
  if (!list || list.length === 0) return null;
  return list[hash(key) % list.length];
}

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
  /** Bu oynayışta sanığın tutumu (senaryo tutum desteklemiyorsa null) */
  demeanor: Demeanor | null;
}

/** Sahnede, tutuma uyan ilk adımın indeksi (from dahil); yoksa -1. */
function nextActiveStep(scene: Scene, d: Demeanor | null, from: number): number {
  for (let i = from; i < scene.steps.length; i++) if (inDemeanor(scene.steps[i], d)) return i;
  return -1;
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
  const first = nextActiveStep(scene, state.demeanor, 0);
  // Bu tutumda hiç adımı olmayan sahne atlanır (doğrulama buna normalde izin vermez).
  if (first === -1) return enterScene(trial, state, scene.next);
  return {
    ...state,
    sceneId: id,
    stepIndex: first,
    awaitingProceed: false,
    pendingUnlock: null,
    visited: [...state.visited, id],
    log: [
      ...state.log,
      { kind: "scene", sceneId: id, title: scene.title, goal: scene.goal },
      ...scene.intro
        .filter((line) => inDemeanor(line, state.demeanor))
        .map((line) => ({ kind: "line" as const, line, byStudent: false })),
    ],
  };
}

export function start(trial: Trial, demeanor: Demeanor | null = trial.demeanors?.[0] ?? null): PlayState {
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
      demeanor,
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
      ...option.response
        .filter((line) => inDemeanor(line, state.demeanor))
        .map((line) => ({ kind: "line" as const, line, byStudent: false })),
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
  const following = state.awaitingProceed ? nextActiveStep(scene, state.demeanor, state.stepIndex + 1) : -1;
  if (state.awaitingProceed && following !== -1) {
    next = { ...state, stepIndex: following, awaitingProceed: false };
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
export function begin(trial: Trial, demeanor?: Demeanor | null): PlayState {
  return withClaim(trial, start(trial, demeanor === undefined ? undefined : demeanor));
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

export interface CriterionRow {
  criterion: Criterion;
  /** Bu ölçütte alınan başarı yüzdesi (0–100); ölçüt sorulmadıysa null */
  percent: number | null;
  /** Toplam puandaki payı (yüzde); sorulmayan ölçütlerin ağırlığı diğerlerine dağılır */
  share: number;
}

/**
 * Karnede gösterilecek döküm: her ölçüt için başarı yüzdesi ve toplamdaki payı.
 * Toplam = Σ (yüzde × pay) / 100, yuvarlanmış — `score` ile aynı hesap, öğrenciye açıklanabilir biçimde.
 */
export function criterionBreakdown(result: Pick<ScoreResult, "byCriterion">): CriterionRow[] {
  const cs = Object.keys(result.byCriterion) as Criterion[];
  const asked = cs.filter((c) => result.byCriterion[c].max > 0);
  const sum = asked.reduce((t, c) => t + CRITERION_WEIGHTS[c], 0);
  return cs.map((c) => {
    const { earned, max } = result.byCriterion[c];
    return {
      criterion: c,
      percent: max ? Math.round((Math.max(0, earned) / max) * 100) : null,
      share: max && sum ? Math.round((CRITERION_WEIGHTS[c] / sum) * 100) : 0,
    };
  });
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
  const allowed = new Set<Demeanor>(trial.demeanors ?? []);
  const checkVariants = (where: string, v?: Demeanor[]) => {
    for (const d of v ?? [])
      if (!allowed.has(d)) errors.push(`${where}: tutum "${d}" senaryonun demeanors listesinde yok`);
  };
  const checkLine = (where: string, l: Line) => {
    if (!speakers.has(l.speaker)) errors.push(`${where}: bilinmeyen konuşmacı "${l.speaker}"`);
    checkVariants(where, l.variants);
  };
  // Her tutumda her sahnenin en az bir adımı olmalı
  for (const s of trial.scenes)
    for (const d of trial.demeanors ?? [])
      if (!s.steps.some((st) => inDemeanor(st, d))) errors.push(`${s.id}: "${d}" tutumunda oynanacak adım yok`);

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
      checkVariants(where, step.variants);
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

export interface VerdictPart {
  label: string;
  text: string;
  type: OptionType;
}

/** Hâkim rolü: `verdictPart` işaretli sorulardaki cevaplar, sorulma sırasıyla ("Kurduğunuz hüküm"). */
export function verdictParts(trial: Trial, state: Pick<PlayState, "answers">): VerdictPart[] {
  const out: VerdictPart[] = [];
  for (const a of state.answers) {
    if (a.kind !== "choice") continue;
    const step = getScene(trial, a.sceneId).steps[a.stepIndex];
    if (step.kind !== "choice" || !step.verdictPart) continue;
    const opt = step.options.find((o) => o.id === a.optionId)!;
    out.push({ label: step.verdictPart, text: opt.text, type: opt.type });
  }
  return out;
}
