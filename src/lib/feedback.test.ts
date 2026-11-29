import { describe, expect, it } from "vitest";
import { buildFeedbackUrl } from "./feedback";

const T = "https://docs.google.com/forms/d/e/ABC/viewform?usp=pp_url&entry.1={vaka}&entry.2={yer}&entry.3={soru}";

describe("geri bildirim bağlantısı", () => {
  it("yer tutucuları kodlayarak doldurur", () => {
    const u = buildFeedbackUrl(T, { vaka: "kantin-kavgasi", yer: "durusma/savci · s3", soru: "Çakı silah mı? (TCK 6/1-f)" })!;
    expect(u).toContain("entry.1=kantin-kavgasi");
    expect(decodeURIComponent(u.split("entry.3=")[1])).toBe("Çakı silah mı? (TCK 6/1-f)");
    expect(u).not.toContain(" ");
  });

  it("Google'ın kodladığı %7B…%7D yer tutucularını da doldurur", () => {
    const u = buildFeedbackUrl("https://docs.google.com/forms/d/e/ABC/viewform?usp=pp_url&entry.1=%7Bvaka%7D&entry.2=%7Byer%7D", {
      vaka: "demir-cubuk",
      yer: "hukum",
    })!;
    expect(u).toBe("https://docs.google.com/forms/d/e/ABC/viewform?usp=pp_url&entry.1=demir-cubuk&entry.2=hukum");
  });

  it("şablon yoksa ya da Google Form değilse bağlantı üretmez", () => {
    expect(buildFeedbackUrl(undefined, { vaka: "x", yer: "y" })).toBeNull();
    expect(buildFeedbackUrl("https://kotu.example/form?x={vaka}", { vaka: "x", yer: "y" })).toBeNull();
  });

  it("uzun soruyu kısaltır", () => {
    const u = buildFeedbackUrl(T, { vaka: "v", yer: "y", soru: "a".repeat(1000) })!;
    expect(decodeURIComponent(u.split("entry.3=")[1]).length).toBe(300);
  });
});
