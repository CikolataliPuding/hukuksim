import { describe, expect, it } from "vitest";
import { ARTICLES, normalize, searchArticles } from "./articles";

describe("madde rehberi", () => {
  it("numara ve fıkra ile bulur", () => {
    expect(searchArticles("86")[0].no).toBe("86");
    expect(searchArticles("m.29")[0].title).toBe("Haksız tahrik");
    expect(searchArticles("86/3-e")[0].no).toBe("86");
    expect(searchArticles("cmk 223")[0].law).toBe("CMK");
  });

  it("kelimeyle ve Türkçe karakter farkını yok sayarak bulur", () => {
    expect(searchArticles("mesru savunma")[0].no).toBe("25");
    expect(searchArticles("TAHRİK").map((a) => a.no)).toContain("29");
    expect(normalize("İTİRAZ Işık")).toBe("itiraz isik");
  });

  it("boş arama tüm listeyi verir; her maddenin başlığı ve özeti var", () => {
    expect(searchArticles("")).toHaveLength(ARTICLES.length);
    for (const a of ARTICLES) {
      expect(a.title.length).toBeGreaterThan(2);
      expect(a.summary.length).toBeGreaterThan(20);
    }
  });
});
