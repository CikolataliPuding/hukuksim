/**
 * Seçenek kalıbı denetimi: aynı cümlenin (yanlış ya da doğru) davadan davaya tekrar etmesi, öğrencinin
 * dosyayı okumadan kalıbı ezberlemesine yol açar. Her seçenek cümlelere bölünür; her cümlenin ilk
 * yedi kelimesi (küçük harf, noktalama ve delil atıfları atılmış) "kalıp anahtarı" olur.
 * Kısa cümleler ("İtirazı reddediyorum") sayılmaz: tek başına ipucu değildir.
 */
export const PATTERN_MIN_CHARS = 25;
export const PATTERN_WORDS = 7;
/** Aynı kalıp en fazla bu kadar farklı vakada geçebilir */
export const MAX_CASES_PER_PATTERN = 3;

export function normalizeClause(t: string): string {
  return t
    .toLocaleLowerCase("tr")
    .replace(/\(d\d+[^)]*\)/g, " ")
    .replace(/[^a-zçğıöşüâîû0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Seçenek metnindeki cümlelerin kalıp anahtarları */
export function patternKeys(text: string): string[] {
  return text
    .split(/[;:.!?](?:\s|$)/)
    .map(normalizeClause)
    .filter((c) => c.length >= PATTERN_MIN_CHARS)
    .map((c) => c.split(" ").slice(0, PATTERN_WORDS).join(" "));
}

/** kalıp anahtarı → geçtiği vaka kimlikleri */
export function patternIndex(items: { caseId: string; text: string }[]): Map<string, Set<string>> {
  const idx = new Map<string, Set<string>>();
  for (const { caseId, text } of items)
    for (const k of new Set(patternKeys(text))) {
      if (!idx.has(k)) idx.set(k, new Set());
      idx.get(k)!.add(caseId);
    }
  return idx;
}
