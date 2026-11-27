import { z } from "zod";

/**
 * Vaka dosyası formatı.
 * Hukukçunun doldurduğu şablon bu yapıya çevrilir. Simülasyondaki tüm modlar
 * (dava dosyası, ceza hesaplama, duruşma, varyasyonlar) bu tek dosyadan beslenir.
 * Yapay zekâ yalnızca burada yazan bilgileri kullanabilir.
 */

export const EvidenceSchema = z.object({
  id: z.string(), // ör. "D1" — yapay zekâ bu id ile atıf yapar
  title: z.string(),
  type: z.enum(["tutanak", "rapor", "kamera", "ifade", "belge", "diger"]),
  content: z.string(),
  /** Bu delil neyi kanıtlıyor? Yalnızca puanlama ve hâkim modülü görür. */
  proves: z.string(),
});

export const CharacterSchema = z.object({
  id: z.string(),
  name: z.string(),
  role: z.enum(["sanik", "tanik", "katilan", "bilirkisi"]),
  personality: z.string(),
  knows: z.array(z.string()), // karakterin bildiği olgular
  doesNotKnow: z.array(z.string()), // sorulursa "bilmiyorum" demesi gerekenler
  hides: z.array(z.string()).default([]), // iyi soru sorulursa ortaya çıkabilecekler
});

export const ArticleRefSchema = z.object({
  article: z.string(), // ör. "86/1", "29"
  note: z.string().optional(),
});

/** Ceza hesaplama girdisi — kural motoru bu adımları işler. */
export const SentencingStepSchema = z.object({
  kind: z.enum([
    "nitelikli_artirim",
    "nitelikli_indirim",
    "tesebbus",
    "istirak",
    "zincirleme",
    "haksiz_tahrik",
    "yas_kucuklugu",
    "akil_hastaligi",
    "takdiri_indirim",
  ]),
  article: z.string(),
  direction: z.enum(["artir", "indir"]),
  /** Oran kesir olarak: 1/2 → [1, 2]. Aralıklı oranlarda vaka yazarının seçtiği değer. */
  fraction: z.tuple([z.number().int().positive(), z.number().int().positive()]),
  rationale: z.string(),
});

export const CaseSchema = z.object({
  id: z.string(),
  title: z.string(),
  level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  tags: z.array(z.string()),
  /** Hukukçu onayı verildi mi? false ise arayüzde "taslak" uyarısı gösterilir. */
  verified: z.boolean(),
  narrative: z.string(),
  evidence: z.array(EvidenceSchema),
  characters: z.array(CharacterSchema),
  qualification: z.object({
    correct: z.array(ArticleRefSchema),
    acceptableAlternatives: z.array(
      z.object({ articles: z.array(ArticleRefSchema), reasoning: z.string() }),
    ),
    discussionPoints: z.array(z.string()),
  }),
  arguments: z.object({
    savci: z.array(z.string()).min(1),
    mudafi: z.array(z.string()).min(1),
  }),
  sentencing: z.object({
    /** Temel ceza gün cinsinden (1 ay = 30 gün, 1 yıl = 12 ay varsayımı — teyit edilecek). */
    baseDays: z.number().int().positive(),
    baseRationale: z.string(),
    steps: z.array(SentencingStepSchema),
  }),
  variations: z.array(
    z.object({ id: z.string(), change: z.string(), expectedEffect: z.string() }),
  ),
  source: z.string().optional(),
});

export type Evidence = z.infer<typeof EvidenceSchema>;
export type Character = z.infer<typeof CharacterSchema>;
export type SentencingStep = z.infer<typeof SentencingStepSchema>;
export type Case = z.infer<typeof CaseSchema>;
