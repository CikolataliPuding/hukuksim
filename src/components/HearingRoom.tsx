"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { PublicCase } from "@/lib/cases/repository";
import type { Line, Look, Ruling, Trial, Variation } from "@/lib/cases/schema";
import { PHASES, ROLE_ICONS, ROLE_LABELS, type Emotion } from "@/lib/trial/phases";
import { demeanorNote, isConviction, noSentenceReason, type VerdictSummary } from "@/lib/cases/outcome";
import {
  JUDGE_REACTION,
  verdictParts,
  begin,
  choose,
  CRITERION_LABELS,
  criterionBreakdown,
  currentStep,
  DEMEANOR_INFO,
  getScene,
  pickDemeanor,
  lastOutcome,
  OPTION_TYPE_LABELS,
  orderOptions,
  presentEvidence,
  proceed,
  score,
  type AnswerOutcome,
  type PlayState,
} from "@/lib/trial/scenario";
import { recordScore } from "@/lib/progress";
import { useEvidenceTags, useNotes, useProgress } from "@/lib/progress-client";
import EvidenceTagBadges, { tagBorder } from "@/components/EvidenceTagBadges";
import { TermText } from "@/components/Terms";
import WhatIf from "@/components/WhatIf";
import type { CountSummary } from "@/lib/sentencing/engine";
import FeedbackLink from "@/components/FeedbackLink";
import ShareReport from "@/components/ShareReport";
import { defaultLook, PortraitSvg, ROLE_LOOKS } from "@/components/Portrait";

/* ------------------------------------------------------------------ */
/* Sabitler                                                            */
/* ------------------------------------------------------------------ */

const EMOTION: Record<Emotion, { icon: string; label: string }> = {
  sakin: { icon: "🙂", label: "sakin" },
  sinirli: { icon: "😠", label: "sinirli" },
  saskin: { icon: "😮", label: "şaşkın" },
  gergin: { icon: "😬", label: "gergin" },
  uzgun: { icon: "😔", label: "üzgün" },
};

const CHARACTER_ROLE_LABEL = {
  sanik: "Sanık",
  tanik: "Tanık",
  katilan: "Katılan",
  bilirkisi: "Bilirkişi",
} as const;

/**
 * Geri bildirimin zamanı seviyeye göre (tasarım ilkesi):
 *  1 → her seçimden sonra tam açıklama (öğretir)
 *  2 → yalnızca kısa değerlendirme (doğru / kısmen / tuzak…), açıklama hükümde
 *  3 → hiçbiri; gerçek duruşma gibi, her şey hükümde
 */
type FeedbackMode = "tam" | "kisa" | "yok";
const FEEDBACK_BY_LEVEL: Record<1 | 2 | 3, FeedbackMode> = { 1: "tam", 2: "kisa", 3: "yok" };

const OUTCOME_LABEL: Record<AnswerOutcome["type"], string> = {
  ...OPTION_TYPE_LABELS,
  dogru_delil: "Doğru delil",
  yanlis_delil: "Yanlış delil",
};

const isGood = (t: AnswerOutcome["type"]) => t === "dogru" || t === "dogru_delil";


/* ------------------------------------------------------------------ */
/* Ana bileşen                                                         */
/* ------------------------------------------------------------------ */

export default function HearingRoom({
  caseData,
  trial,
  verdict,
  sentences,
  hasWorkshop,
  ruling,
  variations = [],
}: {
  caseData: PublicCase;
  trial: Trial;
  /** Vakadaki doğru hüküm ve nitelendirme (hüküm ekranının metinleri buna göre) */
  verdict: VerdictSummary;
  /** Kural motorunun hesapladığı cezalar (çoklu suçta her suç ayrı); boş → ceza gösterilmez (ör. beraat) */
  sentences: CountSummary[];
  /** Ceza şeridi bu vakada açık mı */
  hasWorkshop: boolean;
  /** Esinlenilen gerçek karar (karnede "Yargıtay ne dedi?") */
  ruling: Ruling | null;
  /** "Ya şöyle olsaydı?" bonus soruları (hüküm ekranında) */
  variations?: Variation[];
}) {
  // Sanığın tutumu oynayışa göre değişir; ilk oynayış sunucu ve istemcide aynı (deterministik).
  const [state, setState] = useState<PlayState>(() =>
    begin(trial, pickDemeanor(trial, `${caseData.id}/${trial.role}/0`)),
  );
  /** Görsel roman imleci: log'un kaçıncı kaydına kadar gösterildi */
  const [cursor, setCursor] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [effect, setEffect] = useState<{ text: string; key: number } | null>(null);
  const [showLog, setShowLog] = useState(false);
  const [mobileTab, setMobileTab] = useState<"delil" | "not" | null>(null);
  const [notes, setNotes] = useNotes(caseData.id);
  const [tags] = useEvidenceTags(caseData.id);
  const { update } = useProgress();

  const level = caseData.level as 1 | 2 | 3;
  const feedbackMode = FEEDBACK_BY_LEVEL[level];
  const isJudge = trial.role === "hakim";
  const opponent = trial.role === "savci" ? "mudafi" : "savci";

  const caughtUp = cursor >= state.log.length;
  const step = caughtUp ? currentStep(trial, state) : null;
  const scene = state.sceneId ? getScene(trial, state.sceneId) : null;
  const finished = state.sceneId === null && caughtUp;
  const outcome = lastOutcome(trial, state);

  // Gösterilen son kayıt ve konuşan
  const shown = state.log.slice(0, cursor);
  const current = shown.at(-1);
  const lastLine = [...shown].reverse().find((e) => e.kind === "line");
  const speakerLine: Line | undefined = lastLine?.kind === "line" ? lastLine.line : undefined;
  // Öğrencinin son repliğinden bu yana karşı taraf konuştuysa cevap bir "itiraz"dır.
  const sinceStudent = shown.slice(
    shown.findLastIndex((e) => e.kind === "line" && e.byStudent) + 1,
  );
  const objecting =
    !isJudge &&
    step?.kind === "choice" &&
    sinceStudent.some((e) => e.kind === "line" && e.line.speaker === opponent);

  // Aşama çubuğu: son gösterilen sahne başlığına göre
  const shownScene = [...shown].reverse().find((e) => e.kind === "scene");
  const phaseId =
    finished ? "hukum" : shownScene?.kind === "scene" ? getScene(trial, shownScene.sceneId).phase : scene?.phase;
  const phaseIndex = PHASES.findIndex((p) => p.id === phaseId);

  // Hüküm: puanı bir kez kaydet
  const recorded = useRef(false);
  useEffect(() => {
    if (finished && !recorded.current) {
      recorded.current = true;
      const total = score(trial, state).total;
      update((p) => recordScore(p, caseData.id, trial.role, total));
    }
  }, [finished, trial, state, update, caseData.id]);

  const speakerInfo = (id: string, byStudent = false) => {
    if (byStudent)
      return { name: `Siz · ${ROLE_LABELS[trial.role]}`, role: ROLE_LABELS[trial.role], kind: "student" as const, look: ROLE_LOOKS[trial.role] };
    if (id === "hakim" && isJudge)
      return { name: "Siz · Hâkim", role: "Mahkeme", kind: "student" as const, look: ROLE_LOOKS.hakim };
    if (id === "hakim") return { name: "Hâkim", role: "Mahkeme", kind: "hakim" as const, look: ROLE_LOOKS.hakim };
    if (id === "savci" || id === "mudafi")
      return { name: ROLE_LABELS[id], role: isJudge ? "Taraf" : "Karşı taraf", kind: "opponent" as const, look: ROLE_LOOKS[id] };
    const c = caseData.characters.find((x) => x.id === id);
    return {
      name: c?.name ?? id,
      role: c ? CHARACTER_ROLE_LABEL[c.role] : "",
      kind: "character" as const,
      look: c?.look ?? defaultLook(id),
    };
  };

  const effectCount = useRef(0);
  function flash(text: string) {
    effectCount.current += 1;
    setEffect({ text, key: effectCount.current });
  }

  function advance() {
    if (!caughtUp) {
      setCursor((c) => c + 1);
      return;
    }
    if (state.awaitingProceed) {
      const next = proceed(trial, state);
      setState(next);
      setCursor(Math.min(cursor + 1, next.log.length));
      setSelected(null);
    }
  }

  function confirmChoice() {
    if (!selected) return;
    const next = choose(trial, state, selected);
    if (objecting) flash("İTİRAZ!");
    setState(next);
    setCursor(cursor + 1); // öğrencinin repliği
    setSelected(null);
  }

  function present(evidenceId: string) {
    const next = presentEvidence(trial, state, evidenceId);
    flash("DELİL!");
    setState(next);
    setCursor(cursor + 1);
    setMobileTab(null);
  }

  function restart() {
    const nextAttempt = attempt + 1;
    setAttempt(nextAttempt);
    setState(begin(trial, pickDemeanor(trial, `${caseData.id}/${trial.role}/${nextAttempt}`)));
    setCursor(1);
    setSelected(null);
    recorded.current = false;
  }

  const options = useMemo(
    () =>
      step?.kind === "choice"
        ? orderOptions(step.options, `${state.sceneId}/${state.stepIndex}/${attempt}`)
        : [],
    [step, state.sceneId, state.stepIndex, attempt],
  );

  const canAdvance = !caughtUp || state.awaitingProceed;

  // Klavye: Enter/boşluk ile replik ilerlet
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === "Enter" || e.key === " ") && (!caughtUp || (state.awaitingProceed && caughtUp))) {
        const t = e.target as HTMLElement;
        if (t.tagName === "TEXTAREA" || t.tagName === "INPUT" || t.tagName === "BUTTON") return;
        e.preventDefault();
        advance();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (finished) {
    return (
      <Verdict
        trial={trial}
        state={state}
        verdict={verdict}
        sentences={sentences}
        hasWorkshop={hasWorkshop}
        ruling={ruling}
        caseId={caseData.id}
        variations={variations}
        onRestart={restart}
      />
    );
  }

  const evidenceStep = step?.kind === "evidence";

  // Rol şeridi: bu rolün ilgili olduğu sanık(lar)
  const defendantIds =
    trial.defendants ?? caseData.characters.filter((c) => c.role === "sanik").map((c) => c.id);
  const defendantNames = defendantIds.map((id) => caseData.characters.find((c) => c.id === id)?.name ?? id);

  // Gündem: şu anki konu + karşı tarafın son iddiası (duruşma kaydı uzayınca kaybolmasın)
  const topicScene = shownScene?.kind === "scene" ? getScene(trial, shownScene.sceneId) : scene;
  // Son konuşan (öğrenci ve hâkim dışında; sahne yönergesi "(…)" sayılmaz): taraf, tanık ya da sanık
  const lastClaimEntry = [...shown]
    .reverse()
    .find(
      (e) =>
        e.kind === "line" &&
        !e.byStudent &&
        e.line.speaker !== "hakim" &&
        e.line.speaker !== trial.role &&
        !e.line.text.trim().startsWith("("),
    );
  const lastClaim = lastClaimEntry?.kind === "line" ? lastClaimEntry.line.text : null;
  const lastClaimBy = lastClaimEntry?.kind === "line" ? speakerInfo(lastClaimEntry.line.speaker).name : null;
  const agendaPanel = (
    <section aria-label="Gündem" className="rounded-lg border border-accent/30 bg-surface p-3">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-subtle">📌 Gündem</h2>
      {topicScene && (
        <>
          <p className="mt-2 text-[11px] uppercase tracking-wide text-subtle">Şu anki konu</p>
          <p className="text-sm font-medium text-foreground">{topicScene.title}</p>
          <p className="text-xs text-muted">{topicScene.goal}</p>
        </>
      )}
      <p className="mt-2 text-[11px] uppercase tracking-wide text-subtle">
        Son söz alan · {lastClaimBy ?? (isJudge ? "Taraflar" : ROLE_LABELS[opponent])}
      </p>
      <p className="text-sm italic text-body">
        {lastClaim ? `“${lastClaim}”` : isJudge ? "Taraflar henüz konuşmadı." : "Karşı taraf henüz konuşmadı."}
      </p>
    </section>
  );
  const showFeedback = caughtUp && state.awaitingProceed && outcome && feedbackMode !== "yok";
  const judge = level === 3 || !outcome ? { face: "😐", text: "" } : JUDGE_REACTION[outcome.type];

  const evidencePanel = (
      <section>
        <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-subtle">
          📁 Delil dosyası
        </h2>
        <ul className="mt-2 space-y-2">
          {caseData.evidence.map((e) => (
            <li key={e.id} className={`rounded-lg border border-line bg-surface ${tagBorder(tags[e.id])}`}>
              <details>
                <summary className="cursor-pointer px-3 py-2 text-sm font-medium">
                  <span className="text-accent">{e.id}</span> · {e.title}
                  <span className="ml-1 align-middle">
                    <EvidenceTagBadges tag={tags[e.id]} size="sm" />
                  </span>
                </summary>
                <p className="px-3 pb-3 text-sm text-muted">{e.content}</p>
              </details>
              {evidenceStep && (
                <button
                  onClick={() => present(e.id)}
                  className="m-2 mt-0 rounded-md bg-accent px-3 py-1.5 text-xs font-semibold text-on-accent hover:bg-accent-hover"
                >
                  Delil sun
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>
  );
  const notesPanel = (
      <section>
        <h2 className="text-sm font-semibold uppercase tracking-wide text-subtle">📝 Notlarım</h2>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={6}
          placeholder="Bu dosyaya ait notlarınız (tarayıcınızda saklanır)…"
          className="mt-2 w-full rounded-lg border border-line bg-surface p-2 text-sm text-body placeholder:text-subtle"
        />
      </section>
  );

  return (
    <div className="grid gap-4 md:grid-cols-[1fr_250px] lg:grid-cols-[1fr_300px]">
      <div className="min-w-0 space-y-3">
        {/* Başlık + aşama çubuğu */}
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-sm font-normal text-subtle">
            <Link href={`/vaka/${caseData.id}`} className="hover:text-foreground">
              {caseData.title}
            </Link>{" "}
            · {ROLE_LABELS[trial.role]} olarak · Seviye {level}
          </h1>
          <button onClick={() => setShowLog((v) => !v)} className="text-xs text-subtle underline hover:text-foreground">
            {showLog ? "Kaydı gizle" : "Duruşma kaydı"}
          </button>
        </div>
        <ol
          tabIndex={0}
          className="flex gap-1 overflow-x-auto pb-1 text-xs [scrollbar-width:none]"
          aria-label="Duruşma aşamaları"
        >
          {PHASES.map((p, i) => (
            <li
              key={p.id}
              aria-current={i === phaseIndex ? "step" : undefined}
              className={`flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 ${
                i === phaseIndex
                  ? "bg-primary text-on-primary"
                  : i < phaseIndex
                    ? "bg-surface-muted text-muted"
                    : "text-subtle"
              }`}
            >
              <span aria-hidden>{i < phaseIndex ? "●" : i === phaseIndex ? "◉" : "○"}</span>
              {p.title}
            </li>
          ))}
        </ol>

        <div
          aria-label="Rolünüz"
          className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-primary/30 bg-surface px-3 py-2 text-sm"
        >
          <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-on-primary">
            {ROLE_ICONS[trial.role]} {ROLE_LABELS[trial.role]}
          </span>
          <span className="text-body">
            {trial.role === "mudafi" ? "Savunduğunuz" : "Yargılanan"} {defendantNames.length > 1 ? "sanıklar" : "sanık"}:{" "}
            <strong className="text-foreground">{defendantNames.join(", ")}</strong>
          </span>
          <span className="text-xs text-subtle">
            {isJudge ? "Taraflar: Savcı ve Müdafi · kararları siz veriyorsunuz" : `Karşı taraf: ${ROLE_LABELS[opponent]}`}
          </span>
        </div>

        {!trial.verified && (
          <p className="rounded-lg bg-warn-bg px-3 py-1.5 text-xs text-warn">
            Taslak senaryo — hukuki içerik henüz hukukçu tarafından onaylanmadı.
          </p>
        )}

        {showLog && <Transcript shown={shown} speakerInfo={speakerInfo} />}

        {/* Sahne */}
        <div
          key={effect?.key}
          className={`courtroom-stage relative h-44 overflow-hidden rounded-2xl shadow-inner sm:h-56 ${effect ? "hs-shake" : ""}`}
        >
          {/* Hâkim göstergesi (öğrenci hâkimken gösterilmez) */}
          {!isJudge && (
            <div className="absolute right-3 top-3 flex items-center gap-2 rounded-full bg-black/30 px-3 py-1 text-sm text-white backdrop-blur-sm">
              <span aria-hidden className="text-lg">{judge.face}</span>
              <span className="hidden sm:inline">{judge.text || "Hâkim dinliyor"}</span>
            </div>
          )}
          {scene && (
            <p className="absolute left-3 top-3 max-w-[60%] rounded-md bg-black/30 px-2 py-1 text-xs text-white/90 backdrop-blur-sm">
              {scene.title}
            </p>
          )}
          {speakerLine && current?.kind === "line" && (
            <Portrait info={speakerInfo(speakerLine.speaker, current.byStudent)} emotion={speakerLine.emotion} />
          )}
          {current?.kind === "scene" && (
            <div className="absolute inset-0 flex items-center justify-center p-6 text-center">
              <div>
                <p className="font-serif text-2xl text-white">{current.title}</p>
                <p className="mt-1 text-sm text-white/80">{current.goal}</p>
              </div>
            </div>
          )}
          {effect && (
            <span
              key={effect.key}
              onAnimationEnd={() => setEffect(null)}
              className="hs-stamp pointer-events-none absolute left-1/2 top-1/2 rounded-lg border-4 border-accent bg-surface/90 px-5 py-2 font-serif text-3xl font-bold tracking-wider text-accent sm:text-4xl"
            >
              {effect.text}
            </span>
          )}
        </div>

        {/* Replik kutusu */}
        <div
          role="button"
          tabIndex={canAdvance ? 0 : -1}
          aria-disabled={!canAdvance}
          onClick={() => canAdvance && advance()}
          className={`block w-full rounded-xl border border-line-strong bg-surface p-4 text-left shadow-sm ${
            canAdvance ? "cursor-pointer hover:border-primary" : "cursor-default"
          }`}
          aria-live="polite"
        >
          {current?.kind === "line" ? (
            <>
              <p className="text-xs font-semibold uppercase tracking-wide text-accent">
                {speakerInfo(current.line.speaker, current.byStudent).name}
              </p>
              <p className="mt-1 text-[15px] leading-relaxed text-body">
                <TermText text={current.line.text} interactive="nested" />
              </p>
            </>
          ) : (
            <p className="text-sm text-muted">{current?.kind === "scene" ? current.goal : ""}</p>
          )}
          {(!caughtUp || state.awaitingProceed) && (
            <p className="mt-2 text-right text-xs text-subtle">▶ devam (dokunun ya da Enter)</p>
          )}
        </div>

        {/* Seviyeye göre anında geri bildirim */}
        {showFeedback && outcome && (
          <div
            className={`rounded-xl border-l-4 bg-surface p-3 text-sm shadow-sm ${
              isGood(outcome.type) ? "border-success" : outcome.type === "kismen" ? "border-warn" : "border-danger"
            }`}
          >
            <p className={`font-semibold ${isGood(outcome.type) ? "text-success" : outcome.type === "kismen" ? "text-warn" : "text-danger"}`}>
              {OUTCOME_LABEL[outcome.type]}
            </p>
            {feedbackMode === "tam" && (
              <p className="mt-1 text-body">
                <TermText text={outcome.feedback} />
              </p>
            )}
            {feedbackMode === "kisa" && (
              <p className="mt-1 text-xs text-subtle">Ayrıntılı açıklama hüküm ekranında.</p>
            )}
          </div>
        )}

        {/* Telefonda gündem: seçeneklerin hemen üstünde */}
        {(step?.kind === "choice" || evidenceStep) && <div className="md:hidden">{agendaPanel}</div>}

        {/* Seçenekler */}
        {step?.kind === "choice" && (
          <div className="space-y-2">
            <p className="font-serif text-lg font-semibold">
              <TermText text={step.prompt} />
            </p>
            <div role="radiogroup" className="space-y-2">
              {options.map((o) => (
                <div
                  key={o.id}
                  role="radio"
                  tabIndex={0}
                  aria-checked={selected === o.id}
                  onClick={() => setSelected(o.id)}
                  onKeyDown={(e) => {
                    if (e.target !== e.currentTarget || (e.key !== "Enter" && e.key !== " ")) return;
                    e.preventDefault();
                    setSelected(o.id);
                  }}
                  className={`flex w-full cursor-pointer gap-3 rounded-xl border bg-surface p-3 text-left text-sm shadow-sm transition sm:p-4 ${
                    selected === o.id ? "border-primary ring-2 ring-primary/30" : "border-line-strong hover:border-primary"
                  }`}
                >
                  <span
                    aria-hidden
                    className={`mt-0.5 h-4 w-4 shrink-0 rounded border ${
                      selected === o.id ? "border-primary bg-primary" : "border-line-strong"
                    }`}
                  />
                  <span className="text-body">
                    <TermText text={o.text} interactive="nested" />
                  </span>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between gap-3">
              <FeedbackLink
                label="⚑ Bu soruda hata mı var?"
                vaka={caseData.id}
                yer={`durusma/${trial.role} · ${state.sceneId}`}
                soru={step.prompt}
              />
              <button
                onClick={confirmChoice}
                disabled={!selected}
                className={`rounded-lg px-5 py-2.5 text-sm font-semibold shadow-sm disabled:opacity-40 ${
                  objecting
                    ? "bg-accent font-serif text-base tracking-wide text-on-accent enabled:hover:bg-accent-hover"
                    : "bg-primary text-on-primary enabled:hover:bg-primary-hover"
                }`}
              >
                {isJudge ? "Karar ver" : objecting ? "İtiraz!" : "Söyle"}
              </button>
            </div>
          </div>
        )}

        {evidenceStep && (
          <p className="rounded-xl border border-accent/40 bg-surface p-3 text-sm text-body">
            <span className="font-semibold text-accent">Delil sunma anı:</span> bu iddiaya hangi delille cevap
            veriyorsunuz? Delil dosyasından birini seçip <em>Delil sun</em>&apos;a basın.{" "}
            <FeedbackLink
              label="⚑ Bu adımda hata mı var?"
              vaka={caseData.id}
              yer={`durusma/${trial.role} · ${state.sceneId} · delil`}
              soru={step.kind === "evidence" ? step.claim.text : ""}
            />
          </p>
        )}

        {/* Mobil: delil ve not sekmeleri */}
        <div className="md:hidden">
          <div className="flex gap-2">
            {(["delil", "not"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setMobileTab((v) => (v === t ? null : t))}
                className={`flex-1 rounded-lg border px-3 py-2 text-sm ${
                  mobileTab === t || (t === "delil" && evidenceStep && mobileTab === null)
                    ? "border-primary bg-surface text-foreground"
                    : "border-line bg-surface-muted text-muted"
                }`}
              >
                {t === "delil" ? "📁 Deliller" : "📝 Notlarım"}
              </button>
            ))}
          </div>
          {(mobileTab !== null || evidenceStep) && (
            <div className="mt-3 rounded-xl border border-line bg-surface-muted p-3">
              {mobileTab === "not" ? notesPanel : evidencePanel}
            </div>
          )}
        </div>
      </div>

      {/* Masaüstü: sağ panel */}
      <aside className="hidden md:block">
        <div className="sticky top-4 space-y-4 rounded-2xl border border-line bg-surface-muted p-3">
          {evidencePanel}
          {agendaPanel}
          {notesPanel}
        </div>
      </aside>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Parçalar                                                            */
/* ------------------------------------------------------------------ */

type SpeakerInfo = { name: string; role: string; kind: "student" | "hakim" | "opponent" | "character"; look: Look };

const PORTRAIT_RING: Record<SpeakerInfo["kind"], string> = {
  student: "ring-primary",
  hakim: "ring-[#2b2b33]",
  opponent: "ring-accent",
  character: "ring-white/80",
};

/** Çizim karakter portresi + duygu etiketi. */
function Portrait({ info, emotion }: { info: SpeakerInfo; emotion?: Emotion }) {
  return (
    <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 flex-col items-center">
      <PortraitSvg
        key={`${info.name}-${emotion ?? ""}`}
        look={info.look}
        emotion={emotion}
        title={info.name}
        className={`h-24 w-24 rounded-full shadow-lg ring-4 sm:h-28 sm:w-28 ${PORTRAIT_RING[info.kind]}`}
      />
      <p className="mt-1 rounded bg-black/40 px-2 text-xs text-white">
        {info.name}
        {info.role && info.kind === "character" ? ` · ${info.role}` : ""}
        {emotion ? ` (${EMOTION[emotion].label})` : ""}
      </p>
    </div>
  );
}

function Transcript({
  shown,
  speakerInfo,
}: {
  shown: PlayState["log"];
  speakerInfo: (id: string, byStudent?: boolean) => SpeakerInfo;
}) {
  return (
    <div className="max-h-72 space-y-2 overflow-y-auto rounded-xl border border-line bg-surface p-3 text-sm">
      {shown.map((e, i) =>
        e.kind === "scene" ? (
          <p key={i} className="pt-1 text-xs font-semibold uppercase tracking-wide text-subtle">
            — {e.title} —
          </p>
        ) : (
          <p key={i} className={e.byStudent ? "text-primary" : "text-body"}>
            <span className="font-semibold">{speakerInfo(e.line.speaker, e.byStudent).name}:</span>{" "}
            <TermText text={e.line.text} />
          </p>
        ),
      )}
    </div>
  );
}

function Verdict({
  trial,
  state,
  verdict,
  sentences,
  hasWorkshop,
  ruling,
  caseId,
  variations,
  onRestart,
}: {
  trial: Trial;
  state: PlayState;
  verdict: VerdictSummary;
  sentences: CountSummary[];
  hasWorkshop: boolean;
  ruling: Ruling | null;
  caseId: string;
  variations: Variation[];
  onRestart: () => void;
}) {
  const result = score(trial, state);
  const [whatIf, setWhatIf] = useState<Record<string, string>>({});
  return (
    <section className="mx-auto max-w-3xl space-y-6 rounded-2xl border border-line-strong bg-surface p-5 shadow-sm sm:p-8">
      <header className="border-b border-line pb-4 text-center">
        <p className="text-xs uppercase tracking-[0.2em] text-subtle">Karar</p>
        <h1 className="mt-1 text-3xl font-semibold">Hüküm</h1>
        {trial.role === "hakim" && <JudgeVerdict trial={trial} state={state} />}
        <p className="mt-3 text-sm text-body">
          {trial.role === "hakim" ? "Dosyaya göre doğru hüküm" : "Dosyaya göre hüküm"}:{" "}
          <span className="font-semibold text-foreground">{verdict.label}</span>
        </p>
        <p className="mt-1 text-sm text-body">
          {verdict.articlesLabel}: <TermText text={verdict.articles} />
        </p>
        {isConviction(verdict.outcome) && state.demeanor && (
          <p className="mt-1 text-xs text-subtle">Takdiri indirim (TCK 62) sanığın tutumuna göre ayrıca değerlendirilir.</p>
        )}
        {verdict.alternatives.length > 0 && (
          <details className="mx-auto mt-2 max-w-xl text-left text-xs text-muted">
            <summary className="cursor-pointer text-center text-subtle">Savunulabilir başka nitelendirme</summary>
            <ul className="mt-1 space-y-1">
              {verdict.alternatives.map((a, i) => (
                <li key={i}>
                  <span className="font-medium text-body">{a.articles}</span> — <TermText text={a.reasoning} />
                </li>
              ))}
            </ul>
          </details>
        )}
        {sentences.length > 0 ? (
          <>
            {sentences.length > 1 && (
              <p className="mt-1 text-xs text-subtle">
                Birden fazla suç (gerçek içtima): her suç için ceza ayrı hesaplanır ve ayrı hükmolunur.
              </p>
            )}
            {sentences.map((s, k) => (
              <div key={k} className="mt-2">
                <p className="text-sm text-body">
                  {sentences.length > 1 ? <span className="font-medium">{s.label}: </span> : trial.role === "hakim" ? "Doğru hükümde kural motorunun hesapladığı ceza: " : "Kural motorunun hesapladığı ceza: "}
                  <span className="font-semibold">{s.text}</span>
                </p>
                <ol className="mt-1 space-y-0.5 text-xs text-subtle">
                  <li>Temel ceza: {s.base}</li>
                  {s.rows.map((r, i) => (
                    <li key={i}>
                      {r.label} → {r.after}
                    </li>
                  ))}
                  {s.capped && <li>TCK 61/7: geçici süreli hapis 30 yılı geçemez → 30 yıl</li>}
                </ol>
              </div>
            ))}
            <p className="mt-2 text-xs text-warn">Ceza miktarı ve oranlar taslaktır; hukukçu teyidi bekliyor.</p>
          </>
        ) : (
          <p className="mt-2 text-xs text-warn">{noSentenceReason(verdict.outcome)}</p>
        )}
      </header>

      {state.demeanor && (
        <div className="rounded-xl border border-line bg-surface-muted p-4 text-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-subtle">Bu duruşmada sanığın tutumu</p>
          <p className="mt-1 font-semibold text-foreground">{DEMEANOR_INFO[state.demeanor].label}</p>
          <p className="mt-1 text-body">{demeanorNote(verdict.outcome, DEMEANOR_INFO[state.demeanor].note)}</p>
          {isConviction(verdict.outcome) && (
            <p className="mt-2 text-xs text-subtle">
              Tekrar oynadığınızda sanık farklı bir tutumla gelebilir; takdiri indirim (TCK 62) kararı buna göre değişir.
            </p>
          )}
        </div>
      )}

      <div>
        <h2 className="text-xl font-semibold">Karne: %{result.total}</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-3">
          {criterionBreakdown(result).map(({ criterion: c, percent, share }) => (
            <li key={c} className="rounded-lg bg-surface-muted px-3 py-2 text-sm">
              <p className="text-xs text-subtle">{CRITERION_LABELS[c]}</p>
              <p className="font-semibold">{percent === null ? "Sorulmadı" : `%${percent}`}</p>
              <div className="mt-1 h-1.5 rounded bg-line">
                <div className="h-1.5 rounded bg-primary" style={{ width: `${percent ?? 0}%` }} />
              </div>
              {percent !== null && <p className="mt-1 text-[11px] text-subtle">toplamdaki payı %{share}</p>}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-subtle">
          Toplam, ölçüt yüzdelerinin paylarına göre ortalamasıdır. Kısmen doğru cevap yarım, tuzak sıfır sayılır; usule
          aykırı cevap puan düşürür.
        </p>
        {hasWorkshop && (
          <p className="mt-2 text-xs text-subtle">Ceza hesabı ayrıca hesaplama atölyesinde ölçülür; bu karneye katılmaz.</p>
        )}
      </div>

      {ruling && <WhatYargitaySaid trial={trial} state={state} ruling={ruling} />}
      <WhatIf
        caseId={caseId}
        variations={variations}
        picked={whatIf}
        onPick={(v, o) => setWhatIf((p) => ({ ...p, [v]: o }))}
      />

      <ShareReport caseId={caseId} trial={trial} state={state} whatIf={whatIf} />

      <div>
        <h2 className="text-xl font-semibold">Geri bildirim</h2>
        {result.mistakes.length === 0 ? (
          <p className="mt-2 text-sm text-success">Tüm kararlarınız doğruydu. Tebrikler!</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {result.mistakes.map((m, i) => (
              <li key={i} className="rounded-lg border border-line p-3 text-sm">
                <p className="text-xs text-subtle">
                  {m.sceneTitle} ·{" "}
                  <span className={m.type === "kismen" ? "text-warn" : "text-danger"}>
                    {m.type === "yanlis_delil" ? "Yanlış delil" : OPTION_TYPE_LABELS[m.type]}
                  </span>
                </p>
                <p className="mt-1 italic text-muted">“{m.answer}”</p>
                <p className="mt-2 text-body">
                  <TermText text={m.feedback} />
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>

      <FeedbackLink
        label="⚑ Bu duruşmada hata ya da önerin mi var? Bize yaz"
        vaka={caseId}
        yer={`hukum/${trial.role}`}
      />

      <div className="flex flex-wrap gap-3">
        <button
          onClick={onRestart}
          className="rounded-lg bg-primary px-4 py-2 text-sm text-on-primary hover:bg-primary-hover"
        >
          Tekrar oyna
        </button>
        {hasWorkshop && (
          <Link
            href={`/hesaplama/${caseId}`}
            className="rounded-lg border border-line-strong px-4 py-2 text-sm hover:bg-surface-muted"
          >
            🧮 Ceza hesaplama atölyesi
          </Link>
        )}
        <Link href={`/vaka/${caseId}`} className="rounded-lg border border-line-strong px-4 py-2 text-sm hover:bg-surface-muted">
          Dosyaya dön
        </Link>
        <Link href="/" className="rounded-lg border border-line-strong px-4 py-2 text-sm hover:bg-surface-muted">
          Dosya dolabı
        </Link>
      </div>
    </section>
  );
}

/** Karne: öğrencinin nitelendirme cevapları ile esinlenilen gerçek karar yan yana. */
function WhatYargitaySaid({ trial, state, ruling }: { trial: Trial; state: PlayState; ruling: Ruling }) {
  const mine = state.answers.flatMap((a) => {
    if (a.kind !== "choice") return [];
    const step = getScene(trial, a.sceneId).steps[a.stepIndex];
    if (step.kind !== "choice") return [];
    const o = step.options.find((x) => x.id === a.optionId)!;
    return o.criterion === "nitelendirme" ? [{ prompt: step.prompt, text: o.text, type: o.type }] : [];
  });
  return (
    <div>
      <h2 className="text-xl font-semibold">Yargıtay ne dedi?</h2>
      <p className="mt-1 text-xs text-subtle">
        Bu vaka gerçek bir karardan esinlenmiş kurgusal bir olaydır; olaylar ve kişiler değiştirildi.
      </p>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <section className="rounded-xl border border-line bg-surface-muted p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-subtle">Sizin vardığınız sonuç</p>
          <p className="mt-1 text-xs text-subtle">
            ✓ işareti argümanınızın gücünü gösterir; Yargıtay&apos;ın vardığı sonuçla aynı olmak zorunda değildir.
            Özellikle müdafi ya da ileri seviyede karşı oy görüşünü iyi savunmak da doğru sayılabilir.
          </p>
          {mine.length === 0 ? (
            <p className="mt-2 text-sm text-muted">Bu duruşmada nitelendirme sorusu yoktu.</p>
          ) : (
            <ul className="mt-2 space-y-2 text-sm">
              {mine.map((m, i) => (
                <li key={i}>
                  <p className="text-xs text-subtle">{m.prompt}</p>
                  <p className="text-body">
                    <span
                      aria-label={OPTION_TYPE_LABELS[m.type]}
                      className={m.type === "dogru" ? "text-success" : m.type === "kismen" ? "text-warn" : "text-danger"}
                    >
                      {m.type === "dogru" ? "✓" : m.type === "kismen" ? "~" : "✗"}
                    </span>{" "}
                    {m.text}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="rounded-xl border border-primary/30 bg-surface p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">Gerçek karar</p>
          <p className="mt-1 text-sm font-medium text-foreground">{ruling.court}</p>
          <p className="text-sm text-accent">{ruling.outcome}</p>
          <p className="mt-2 text-sm text-body">
            <TermText text={ruling.summary} />
          </p>
          <p className="mt-2 rounded-lg bg-info-bg p-2 text-sm text-info">
            <span className="font-semibold">İlke:</span> {ruling.principle}
          </p>
          {ruling.dissent && (
            <p className="mt-2 text-sm text-muted">
              <span className="font-semibold">Karşı oy:</span> {ruling.dissent}
            </p>
          )}
          <p className="mt-2 text-xs text-warn">
            Vaka bu karardan esinlenen kurgusal bir olaydır; isimler, yerler ve bazı olgular değiştirildi. Künye ve özet
            hukukçu teyidi bekliyor.
          </p>
        </section>
      </div>
    </div>
  );
}

/** Hâkim rolü: öğrencinin kurduğu hüküm, kâğıt üzerindeki karar gibi. */
function JudgeVerdict({ trial, state }: { trial: Trial; state: PlayState }) {
  // Hüküm satırı her zaman en üstte; diğerleri soruldukları sırayla
  const parts = verdictParts(trial, state).sort((x, y) => Number(y.label === "Hüküm") - Number(x.label === "Hüküm"));
  if (parts.length === 0) return null;
  return (
    <div className="mt-4 rounded-xl border border-line-strong bg-surface-muted p-4 text-left">
      <p className="text-xs font-semibold uppercase tracking-wide text-subtle">Kurduğunuz hüküm</p>
      <dl className="mt-2 space-y-2 text-sm">
        {parts.map((p, i) => (
          <div key={i}>
            <dt className="text-xs font-medium text-muted">{p.label}</dt>
            <dd className="text-body">
              <span aria-hidden className={isGood(p.type) ? "text-success" : p.type === "kismen" ? "text-warn" : "text-danger"}>
                {isGood(p.type) ? "✓ " : p.type === "kismen" ? "◐ " : "✗ "}
              </span>
              <TermText text={p.text} />
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
