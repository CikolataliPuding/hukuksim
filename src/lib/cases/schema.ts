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

export const TimelineEventSchema = z.object({
  /** Gösterilecek zaman, ör. "14:32:10", "3 hafta önce", "Olay günü 16.00" */
  time: z.string(),
  title: z.string(),
  detail: z.string().optional(),
  /** Bu olayı gösteren deliller */
  evidence: z.array(z.string()).optional(),
});

export const RulingSchema = z.object({
  /** Künye: daire, esas/karar no, tarih */
  court: z.string(),
  /** Sonuç, ör. "Bozma (oybirliği)" */
  outcome: z.string(),
  /** Gerçek olayın ve kararın anonim özeti */
  summary: z.string(),
  /** Öğretici ilke */
  principle: z.string(),
  /** Varsa karşı oy */
  dissent: z.string().optional(),
  /** Kurgusal vakanın karardan farkı, teyit notu vb. */
  note: z.string().optional(),
});

/** Çizim portrenin görünümü (yoksa kimlikten üretilir). */
export const LookSchema = z.object({
  skin: z.number().int().min(0).max(4),
  hair: z.enum(["kisa", "orta", "dalgali", "uzun", "topuz", "kel"]),
  hairColor: z.enum(["siyah", "kahve", "kumral", "sari", "kir", "kizil"]),
  age: z.enum(["genc", "orta", "yasli"]),
  glasses: z.boolean().default(false),
  outfit: z.enum(["cubbe", "cubbe_avukat", "gomlek", "ceket", "kazak", "sweat", "onluk"]),
});
export type Look = z.infer<typeof LookSchema>;

export const CharacterSchema = z.object({
  id: z.string(),
  name: z.string(),
  /** Karakter kartındaki kısa, tarafsız tanıtım (gizli bilgi içermez). Yoksa kart yalnızca rolü gösterir. */
  bio: z.string().optional(),
  look: LookSchema.optional(),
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
  /** Oran kesir olarak: 1/2 → [1, 2]. Aralıklı oranlarda vaka yazarının seçtiği değer. Süreli cezada zorunlu. */
  fraction: z.tuple([z.number().int().positive(), z.number().int().positive()]).optional(),
  /**
   * Müebbet / ağırlaştırılmış müebbet bir aralığa dönüşürken (ör. TCK 29: 12–18 yıl) vaka yazarının
   * aralıktan seçtiği süre, gün cinsinden. Motor aralık dışını hata sayar.
   */
  chosenDays: z.number().int().positive().optional(),
  rationale: z.string(),
});

export const PENALTY_KINDS = ["sureli", "muebbet", "agirlastirilmis_muebbet"] as const;

/** Bir suçun ceza hesabı. Temel ceza süreli (gün) ya da müebbet / ağırlaştırılmış müebbet olabilir. */
export const SentencingSchema = z
  .object({
    /** Çoklu suçta suçun adı, ör. "Kasten öldürme (TCK 81/1)" */
    label: z.string().optional(),
    base: z.enum(PENALTY_KINDS).default("sureli"),
    /** Temel ceza gün cinsinden (1 ay = 30 gün, 1 yıl = 12 ay varsayımı — teyit edilecek). Süreli cezada zorunlu. */
    baseDays: z.number().int().positive().optional(),
    baseRationale: z.string(),
    steps: z.array(SentencingStepSchema),
  })
  .refine((x) => x.base !== "sureli" || x.baseDays !== undefined, {
    message: "Süreli temel cezada baseDays zorunlu",
  });

/* ------------------------------------------------------------------ */
/* Seçenekli (dallanan) duruşma — "inci dizisi" sahne yapısı           */
/* ------------------------------------------------------------------ */

/** phases.ts içindeki PhaseId ile aynı olmalı (testle kontrol ediliyor). */
export const PHASE_IDS = ["iddianame", "sorgu", "delil", "mutalaa", "savunma", "hukum"] as const;
export const EMOTIONS = ["sakin", "sinirli", "saskin", "gergin", "uzgun"] as const;
export const OPTION_TYPES = ["dogru", "kismen", "tuzak", "usule_aykiri"] as const;
export const CRITERIA = ["nitelendirme", "delil", "gerekce"] as const;

/**
 * Sanığın tutumu (TCK 62/2: fiilden sonraki ve yargılama sürecindeki davranış). Her oynayışta
 * bir tutum seçilir; replik ve adımlar `variants` ile yalnızca belirli tutumlarda görünür.
 */
export const DEMEANORS = ["pisman", "susar", "inkar", "magduru_suclar", "yalan"] as const;
const VariantsSchema = z.array(z.enum(DEMEANORS)).min(1).optional();

export const LineSchema = z.object({
  /** Karakter id'si, "savci", "mudafi" veya "hakim" */
  speaker: z.string(),
  emotion: z.enum(EMOTIONS).optional(),
  text: z.string(),
  /** Yalnızca bu tutumlarda söylenir (yoksa her zaman) */
  variants: VariantsSchema,
});

/**
 * Seçenek puanı türden gelir; dosyada yazılmaz (elle yazılan puan hata kaynağıydı).
 * TASLAK — puanlar hukukçu/eğitimci teyidi bekliyor.
 */
export const OPTION_POINTS: Record<(typeof OPTION_TYPES)[number], number> = {
  dogru: 10,
  kismen: 5,
  tuzak: 0,
  usule_aykiri: -5,
};
export const EVIDENCE_POINTS = 10;

/** Dosyada yazılan seçenek: id, puan ve ölçüt yok — okurken doldurulur. */
export const OptionInputSchema = z.object({
  /** Öğrencinin söylediği */
  text: z.string(),
  type: z.enum(OPTION_TYPES),
  /** Karşı taraf / hâkim / karakter cevabı */
  response: z.array(LineSchema),
  /** Neden doğru/yanlış, hangi madde — hüküm ekranında gösterilir */
  feedback: z.string(),
  /** Nadir: gerçek dallanma. Sahne bitince bu sahneye gidilir. */
  unlocksScene: z.string().optional(),
});

/**
 * Seçenekli soru. Dosyada `criterion` soru başına bir kez yazılır; okurken her
 * seçeneğe `id` (sıraya göre a, b, c, d), `points` (türden) ve `criterion` eklenir.
 */
export const ChoiceStepSchema = z
  .object({
    kind: z.literal("choice"),
    prompt: z.string(),
    /** Bu sorunun puanladığı ölçüt */
    criterion: z.enum(CRITERIA),
    options: z.array(OptionInputSchema).min(3).max(4),
    /** Yalnızca bu tutumlarda sorulur (yoksa her zaman) */
    variants: VariantsSchema,
    /**
     * Hâkim rolünde bu cevap hükmün bir parçasıdır; hüküm ekranında "Kurduğunuz hüküm" altında
     * bu başlıkla listelenir (ör. "Hüküm", "Suç vasfı", "Delil kararı", "Takdiri indirim").
     */
    verdictPart: z.string().max(40).optional(),
  })
  .transform(({ kind, prompt, criterion, options, variants, verdictPart }) => ({
    kind,
    prompt,
    variants,
    ...(verdictPart ? { verdictPart } : {}),
    options: options.map((o, i) => ({
      id: "abcd"[i],
      ...o,
      points: OPTION_POINTS[o.type],
      criterion,
    })),
  }));

export const EvidenceStepSchema = z.object({
  kind: z.literal("evidence"),
  /** Karşı tarafın iddiası; öğrenci buna delille cevap verir */
  claim: LineSchema,
  /** Kabul edilen delil id'lerinden herhangi biri doğru sayılır */
  correctEvidence: z.array(z.string()).min(1),
  points: z.number().int().positive().default(EVIDENCE_POINTS),
  onCorrect: z.array(LineSchema),
  onWrong: z.array(LineSchema),
  explanation: z.string(),
  /** Yalnızca bu tutumlarda oynanır (yoksa her zaman) */
  variants: VariantsSchema,
});

export const StepSchema = z.union([ChoiceStepSchema, EvidenceStepSchema]);

export const SceneSchema = z.object({
  id: z.string(),
  title: z.string(),
  phase: z.enum(PHASE_IDS),
  /** Öğrenme hedefi */
  goal: z.string(),
  intro: z.array(LineSchema),
  steps: z.array(StepSchema).min(1),
  /** Varsayılan sonraki sahne; null → hüküm */
  next: z.string().nullable(),
});

/** Rol dosya adından gelir (savci.json / mudafi.json / hakim.json); dosyaya yazılmaz. */
/* ------------------------------------------------------------------ */
/* Nitelendirme sihirbazı (data/cases/<id>/nitelendirme.json)          */
/* fiil → manevi unsur → hukuka uygunluk → kusur → suç tipi            */
/* ------------------------------------------------------------------ */

export const WIZARD_STEP_KEYS = ["fiil", "manevi", "hukukaUygunluk", "kusur", "sucTipi"] as const;

/**
 * "Ya şöyle olsaydı?": tek bir olgu değişir, öğrenci sonucun nasıl değiştiğini seçer.
 * Soru isteğe bağlı; hüküm ekranında puana sayılmayan bonus olarak sorulur. Seçenek id'si (a–d) okurken eklenir.
 */
export const VariationSchema = z
  .object({
    id: z.string(),
    /** Değişen olgu, ör. "Darbe göğüs bölgesine yapılsaydı" */
    change: z.string(),
    /** Kısa açıklama (cevaptan sonra gösterilir) */
    expectedEffect: z.string(),
    question: z
      .object({
        prompt: z.string(),
        options: z
          .array(z.object({ text: z.string(), type: z.enum(OPTION_TYPES), feedback: z.string() }))
          .length(4),
      })
      .optional(),
  })
  .transform((v) => ({
    ...v,
    question: v.question && {
      ...v.question,
      options: v.question.options.map((o, i) => ({ ...o, id: String.fromCharCode(97 + i) })),
    },
  }));
export type Variation = z.infer<typeof VariationSchema>;

export const WizardOptionSchema = z.object({
  text: z.string(),
  /** Birden fazla doğru olabilir (tartışmalı noktalar) */
  correct: z.boolean(),
  /** Bu seçenek seçilince gösterilen açıklama (madde/delil ile) */
  feedback: z.string(),
});

export const WizardStepSchema = z.object({
  /** Vakaya özel soru, ör. "Sanığın hangi fiili değerlendirilecek?" */
  prompt: z.string(),
  options: z.array(WizardOptionSchema).min(2).max(4),
  /** Bu adımı gerekçelendirmeye yeten deliller (biri seçilirse yeterli) */
  evidence: z.array(z.string()).min(1),
  /** Adım sonunda gösterilen kısa özet açıklama */
  explanation: z.string(),
});

export const WizardSchema = z.object({
  /** Hukukçu onayı. Yeni veri her zaman false başlar. */
  verified: z.boolean(),
  fiil: WizardStepSchema,
  manevi: WizardStepSchema,
  hukukaUygunluk: WizardStepSchema,
  kusur: WizardStepSchema,
  sucTipi: WizardStepSchema,
});

export const TrialSchema = z.object({
  role: z.enum(["savci", "mudafi", "hakim"]),
  /** Hukukçu onayı. Yeni senaryolar her zaman false başlar. */
  verified: z.boolean(),
  /**
   * Bu rolün ilgili olduğu sanık(lar): müdafide savunulan, savcıda yargılanan sanık.
   * Boşsa vakadaki bütün sanıklar. Birden fazla sanıklı vakada müdafi için mutlaka yazılır
   * (tek avukat çatışan sanıkları savunamaz).
   */
  defendants: z.array(z.string()).min(1).optional(),
  /** Bu senaryonun desteklediği sanık tutumları; en az iki. Yoksa tutum yok. */
  demeanors: z.array(z.enum(DEMEANORS)).min(2).optional(),
  /** İlk sahne scenes[0]'dır. */
  scenes: z.array(SceneSchema).min(1),
});

/** Vakadaki doğru hüküm (duruşmada yargılanan sanık(lar) için). Hüküm ekranının metinleri buna göre üretilir. */
export const CASE_OUTCOMES = ["mahkumiyet", "kismen_beraat", "beraat", "dusme"] as const;
export type CaseOutcome = (typeof CASE_OUTCOMES)[number];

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
  outcome: z.enum(CASE_OUTCOMES),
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
  /**
   * Ceza hesabı (kural motoru). İsteğe bağlı: motor şimdilik tek suç hesaplar; birden fazla
   * suç (gerçek içtima) olan vakalarda motor genişletilene kadar boş bırakılır, ceza elle yazılmaz.
   */
  sentencing: SentencingSchema.optional(),
  /**
   * Birden fazla suç (gerçek içtima): her suç için ayrı hesap, ayrı hüküm. Varsa `sentencing` yazılmaz.
   * Cezaların infazda nasıl birleşeceği motorun dışındadır (TASLAK).
   */
  sentencingCounts: z.array(SentencingSchema).min(2).optional(),
  variations: z.array(VariationSchema),
  source: z.string().optional(),
  /** Uzun olaylarda "özet / tam metin" geçişi için kısa anlatım (2–3 cümle). */
  summary: z.string().optional(),
  /** Soruşturma masası zaman çizelgesi (özellikle seviye 3). Kronolojik sırada. */
  timeline: z.array(TimelineEventSchema).optional(),
  /** Karnede "Yargıtay ne dedi?": esinlenilen gerçek karar (anonim). */
  ruling: RulingSchema.optional(),
  /** Nitelendirme sihirbazı (ayrı dosyadan yüklenir). */
  wizard: WizardSchema.optional(),
  /** Seçenekli duruşma senaryoları (rol başına bir tane). */
  trials: z
    .object({ savci: TrialSchema.optional(), mudafi: TrialSchema.optional(), hakim: TrialSchema.optional() })
    .optional(),
});

export type Evidence = z.infer<typeof EvidenceSchema>;
export type Character = z.infer<typeof CharacterSchema>;
export type SentencingStep = z.infer<typeof SentencingStepSchema>;
export type Sentencing = z.output<typeof SentencingSchema>;
export type PenaltyKind = (typeof PENALTY_KINDS)[number];
export type Case = z.infer<typeof CaseSchema>;
export type Ruling = z.infer<typeof RulingSchema>;
export type Wizard = z.infer<typeof WizardSchema>;
export type WizardStep = z.infer<typeof WizardStepSchema>;
export type WizardStepKey = (typeof WIZARD_STEP_KEYS)[number];
export type TimelineEvent = z.infer<typeof TimelineEventSchema>;
export type Line = z.infer<typeof LineSchema>;
export type Option = z.output<typeof ChoiceStepSchema>["options"][number];
export type Step = z.infer<typeof StepSchema>;
export type Scene = z.infer<typeof SceneSchema>;
export type Trial = z.infer<typeof TrialSchema>;
export type Demeanor = (typeof DEMEANORS)[number];
export type Criterion = (typeof CRITERIA)[number];
export type OptionType = (typeof OPTION_TYPES)[number];
