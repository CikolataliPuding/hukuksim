import { describe, expect, it } from "vitest";
import path from "node:path";
import { loadCasesFrom } from "@/lib/cases/load";
import { MAX_CASES_PER_PATTERN, patternIndex, patternKeys } from "./distractors";

const cases = loadCasesFrom(path.join(process.cwd(), "data", "cases"));

const items = cases.flatMap((c) =>
  (["savci", "mudafi", "hakim"] as const).flatMap((r) =>
    (c.trials?.[r]?.scenes ?? []).flatMap((s) =>
      s.steps.flatMap((st) =>
        st.kind === "choice" ? st.options.map((o) => ({ caseId: c.id, where: `${r}/${s.id}`, text: o.text })) : [],
      ),
    ),
  ),
);
const index = patternIndex(items);

describe("seçenek kalıpları", () => {
  it("kalıp anahtarı: kısa cümle sayılmaz, delil atfı ve noktalama yok sayılır", () => {
    expect(patternKeys("İtirazı reddediyorum; soru dosyadaki olguyu (D2) soruyor ve yönlendirici değil.")).toEqual([
      "soru dosyadaki olguyu soruyor ve yönlendirici değil",
    ]);
  });

  it.each(cases.map((c) => [c.id] as const))(
    `%s: seçenek cümleleri başka vakalarla kalıp olarak tekrar etmiyor (en fazla ${MAX_CASES_PER_PATTERN} vaka)`,
    (id) => {
      const repeated = items
        .filter((x) => x.caseId === id)
        .flatMap((x) =>
          patternKeys(x.text)
            .filter((k) => index.get(k)!.size > MAX_CASES_PER_PATTERN)
            .map((k) => `${x.where}: "${k}…" (${index.get(k)!.size} vaka)`),
        );
      expect(repeated).toEqual([]);
    },
  );
});
