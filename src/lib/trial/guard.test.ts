import { describe, expect, it } from "vitest";
import path from "node:path";
import { loadCaseDir } from "@/lib/cases/load";
import { checkReply, extractJson } from "./guard";

const c = loadCaseDir(path.join(process.cwd(), "data/cases/kantin-kavgasi"));

describe("uydurma kontrolü", () => {
  it("dosyadaki delile atıf geçer", () => {
    const r = checkReply(
      { speaker: "mudafi", emotion: "sakin", text: "D1 kaydı tek darbeyi gösteriyor.", citedEvidence: ["D1"] },
      c,
      ["mudafi"],
    );
    expect(r.ok).toBe(true);
  });
  it("dosyada olmayan delil reddedilir", () => {
    const r = checkReply(
      { speaker: "mudafi", emotion: "sakin", text: "D9 numaralı rapora göre...", citedEvidence: [] },
      c,
      ["mudafi"],
    );
    expect(r.ok).toBe(false);
  });
  it("yanlış konuşmacı reddedilir", () => {
    const r = checkReply({ speaker: "hakim", emotion: "sakin", text: "Karar...", citedEvidence: [] }, c, [
      "savci",
    ]);
    expect(r.ok).toBe(false);
  });
  it("```json bloğundan JSON çıkarılır", () => {
    expect(extractJson('```json\n{"a":1}\n```')).toEqual({ a: 1 });
  });
});
