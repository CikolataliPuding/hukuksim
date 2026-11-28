"use client";

import { useCallback, useEffect, useState } from "react";
import { EMPTY_PROGRESS, parseProgress, type Progress } from "./progress";

/**
 * İlerleme ve notlar tarayıcıda (localStorage) tutulur: giriş sistemi gelene kadar pilot için.
 * Gizli pencere / engellenmiş depolama durumunda sessizce boş başlar; her erişim try/catch'li.
 */
const PROGRESS_KEY = "hukuksim:progress:v1";
const notesKey = (caseId: string) => `hukuksim:notes:${caseId}`;

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* depolama kapalı: ilerleme bu oturumla sınırlı kalır */
  }
}

export function loadProgress(): Progress {
  const raw = read(PROGRESS_KEY);
  if (!raw) return EMPTY_PROGRESS;
  try {
    return parseProgress(JSON.parse(raw));
  } catch {
    return EMPTY_PROGRESS;
  }
}

export function saveProgress(p: Progress) {
  write(PROGRESS_KEY, JSON.stringify(p));
}

/**
 * İlerlemeyi sunucu HTML'iyle uyuşmazlık olmadan okur: ilk çizimde boş, mount sonrası dolu.
 * `ready` false iken puan ve kilit gösterilmemeli.
 */
export function useProgress() {
  const [progress, setProgress] = useState<Progress>(EMPTY_PROGRESS);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // Depodan okuma yalnızca istemcide yapılabilir; ilk çizim sunucuyla aynı kalsın diye burada.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProgress(loadProgress());
    setReady(true);
  }, []);
  const update = useCallback((fn: (p: Progress) => Progress) => {
    setProgress((prev) => {
      const next = fn(prev);
      if (next !== prev) saveProgress(next);
      return next;
    });
  }, []);
  return { progress, ready, update };
}

/** Vaka başına öğrenci notu; soruşturma masası ve duruşma aynı notu paylaşır. */
export function useNotes(caseId: string) {
  const [notes, setNotes] = useState("");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNotes(read(notesKey(caseId)) ?? "");
  }, [caseId]);
  const change = useCallback(
    (value: string) => {
      setNotes(value);
      write(notesKey(caseId), value);
    },
    [caseId],
  );
  return [notes, change] as const;
}

/* ------------------------------------------------------------------ */
/* Delil etiketleri (soruşturma masası ↔ duruşma salonu)               */
/* ------------------------------------------------------------------ */

export type EvidenceDirection = "lehe" | "aleyhe";
export interface EvidenceTag {
  onemli?: boolean;
  /** Sanık lehine mi aleyhine mi */
  yon?: EvidenceDirection;
}
export type EvidenceTags = Record<string, EvidenceTag>;

const tagsKey = (caseId: string) => `hukuksim:tags:${caseId}`;

function parseTags(raw: string | null): EvidenceTags {
  if (!raw) return {};
  try {
    const obj = JSON.parse(raw) as Record<string, unknown>;
    const out: EvidenceTags = {};
    for (const [id, v] of Object.entries(obj ?? {})) {
      if (!v || typeof v !== "object") continue;
      const t = v as Record<string, unknown>;
      out[id] = {
        onemli: t.onemli === true || undefined,
        yon: t.yon === "lehe" || t.yon === "aleyhe" ? t.yon : undefined,
      };
    }
    return out;
  } catch {
    return {};
  }
}

export function useEvidenceTags(caseId: string) {
  const [tags, setTags] = useState<EvidenceTags>({});
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTags(parseTags(read(tagsKey(caseId))));
  }, [caseId]);
  const toggle = useCallback(
    (evidenceId: string, change: "onemli" | EvidenceDirection) => {
      setTags((prev) => {
        const cur = prev[evidenceId] ?? {};
        const next: EvidenceTag =
          change === "onemli"
            ? { ...cur, onemli: !cur.onemli || undefined }
            : { ...cur, yon: cur.yon === change ? undefined : change };
        const all = { ...prev, [evidenceId]: next };
        write(tagsKey(caseId), JSON.stringify(all));
        return all;
      });
    },
    [caseId],
  );
  return [tags, toggle] as const;
}
