/**
 * Geri bildirim: Google Form'un "önceden doldurulmuş bağlantısı" kullanılır; sitede sunucu tarafı
 * kayıt ya da anahtar yoktur. Şablon NEXT_PUBLIC_FEEDBACK_URL ortam değişkeninden gelir ve
 * {vaka}, {yer}, {soru} yer tutucularını içerir, ör.:
 *   https://docs.google.com/forms/d/e/<ID>/viewform?usp=pp_url&entry.111={vaka}&entry.222={yer}&entry.333={soru}
 * Değişken boşsa düğmeler hiç gösterilmez.
 */
export interface FeedbackContext {
  /** Vaka kimliği, ör. "kantin-kavgasi" */
  vaka: string;
  /** Ekran/konum, ör. "durusma/savci · s3-delil" */
  yer: string;
  /** İlgili soru metni (kısaltılır) */
  soru?: string;
}

const MAX_SORU = 300;

export function buildFeedbackUrl(template: string | undefined, ctx: FeedbackContext): string | null {
  if (!template || !/^https:\/\/(docs\.google\.com\/forms|forms\.gle)\//.test(template)) return null;
  const soru = (ctx.soru ?? "").replace(/\s+/g, " ").trim();
  const values: Record<string, string> = {
    vaka: ctx.vaka,
    yer: ctx.yer,
    soru: soru.length > MAX_SORU ? soru.slice(0, MAX_SORU - 1) + "…" : soru,
  };
  // Google "önceden doldurulmuş bağlantı" süslü parantezleri %7B…%7D olarak kodlar; ikisini de kabul et
  return template.replace(/\{(vaka|yer|soru)\}|%7B(vaka|yer|soru)%7D/gi, (_, a?: string, b?: string) =>
    encodeURIComponent(values[(a ?? b)!.toLowerCase()]),
  );
}

export const FEEDBACK_TEMPLATE = process.env.NEXT_PUBLIC_FEEDBACK_URL;
