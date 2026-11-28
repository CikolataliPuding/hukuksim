/**
 * Terim sözlüğü — oyunda geçen hukuk terimlerinin kısa açıklamaları.
 *
 * ⚠️ Kısa, öğretici açıklamalardır; kanun metni değildir ve hukukçu teyidi bekler (TASLAK).
 * Oran ve ceza aralığı yazılmaz. Her terim ilgili maddelere (madde rehberi) bağlanır.
 *
 * `findTerms` metin içinde hem bu terimleri hem de "TCK 62/2", "CMK 147" gibi madde
 * atıflarını bulur; arayüz bunları dokunulabilir hâle getirir.
 */
import { ARTICLES, normalize, type ArticleEntry, type Law } from "./articles";

export interface Term {
  id: string;
  /** Ekranda görünen ad */
  label: string;
  /** Metinde aranacak kökler (ekler kendiliğinden eşleşir: "tahrik" → "tahrikin") */
  match: string[];
  short: string;
  /** İlgili maddeler, ör. "TCK 29" */
  articles?: string[];
}

export const TERMS: Term[] = [
  // Kusur, kast, hukuka uygunluk
  { id: "kast", label: "Kast", match: ["kast", "doğrudan kast"], short: "Suçun kanuni tanımındaki unsurları bilerek ve isteyerek gerçekleştirmek. Öldürme mi yaralama mı tartışmasında kastın yönü; alet, hedef bölge, darbe sayısı ve olay sonrası davranışlardan çıkarılır.", articles: ["TCK 21"] },
  { id: "olasi-kast", label: "Olası kast", match: ["olası kast"], short: "Fail sonucu öngörür ve 'olursa olsun' diyerek kabullenir. Doğrudan kasttan farkı: sonuç istenmez ama göze alınır.", articles: ["TCK 21"] },
  { id: "taksir", label: "Taksir", match: ["taksir", "taksirle", "bilinçli taksir"], short: "Dikkat ve özen yükümlülüğüne aykırılık sonucu, öngörülmeyen bir neticeye yol açmak. Bilinçli taksirde netice öngörülür ama istenmez; olası kasttan farkı da budur.", articles: ["TCK 22"] },
  { id: "mesru-savunma", label: "Meşru savunma", match: ["meşru savunma", "meşru müdafaa"], short: "Haksız ve süren (ya da tekrarı muhakkak) bir saldırıyı, o anki durumla orantılı biçimde defetmek. Şartları varsa fiil hukuka uygun olur, ceza verilmez.", articles: ["TCK 25"] },
  { id: "sinirin-asilmasi", label: "Sınırın aşılması", match: ["sınırın aşılması", "sınırı aşma"], short: "Meşru savunma gibi bir hukuka uygunluk nedeninde sınırın kast olmadan aşılması. Mazur görülebilir heyecan, korku veya telaştan kaynaklanıyorsa ayrıca değerlendirilir.", articles: ["TCK 27"] },
  { id: "hukuka-uygunluk", label: "Hukuka uygunluk nedeni", match: ["hukuka uygunluk"], short: "Fiili baştan hukuka uygun hâle getiren durumlar: meşru savunma, hakkın kullanılması, ilgilinin rızası, kanun hükmünü yerine getirme gibi.", articles: ["TCK 25", "TCK 26"] },
  { id: "riza", label: "İlgilinin rızası", match: ["ilgilinin rızası"], short: "Kişinin üzerinde mutlak tasarruf yetkisi olan bir hakkı için verdiği geçerli rıza fiili hukuka uygun kılabilir. Hileyle alınan rıza geçerli sayılmaz.", articles: ["TCK 26"] },
  { id: "hata", label: "Hata", match: ["hata hükümleri", "kişide hata", "kaçınılmaz hata"], short: "Failin olayın maddi unsurları ya da bir sorumluluk nedeninin koşulları hakkında yanılması. Hangi tür hatanın hangi sonucu doğurduğu maddede ayrı ayrı düzenlenir.", articles: ["TCK 30"] },
  { id: "kusur", label: "Kusur", match: ["kusur yeteneği", "kusurluluk"], short: "Failin fiilinden dolayı kınanabilmesi. Yaş küçüklüğü, akıl hastalığı, kaçınılmaz hata gibi durumlar kusuru kaldırabilir veya azaltabilir.", articles: ["TCK 31"] },

  // Ceza belirleme
  { id: "haksiz-tahrik", label: "Haksız tahrik", match: ["haksız tahrik", "tahrik"], short: "Mağdurun haksız bir fiilinin failde yarattığı hiddet veya şiddetli elem etkisiyle suç işlenmesi. Ceza indirilir; oranı haksız fiilin ağırlığına göre takdir edilir. Olay anındaki fiile dayanır, sonradan söylenenlere değil.", articles: ["TCK 29"] },
  { id: "takdiri-indirim", label: "Takdiri indirim", match: ["takdiri indirim"], short: "Failin geçmişi, sosyal ilişkileri, fiilden sonraki ve yargılama sürecindeki davranışları ile cezanın geleceğine etkisi gibi nedenlerle mahkemenin takdiren yaptığı indirim. Uygulansa da uygulanmasa da gerekçe gösterilir; otomatik değildir.", articles: ["TCK 62"] },
  { id: "temel-ceza", label: "Temel ceza", match: ["temel ceza"], short: "Hesaplamanın başlangıç noktası: kanundaki alt ve üst sınır arasında, suçun işleniş biçimi, zararın ağırlığı, kastın yoğunluğu gibi ölçütlerle belirlenen ceza. Sonra artırım ve indirimler sırayla uygulanır.", articles: ["TCK 61"] },
  { id: "nitelikli-hal", label: "Nitelikli hâl", match: ["nitelikli hâl", "nitelikli hal"], short: "Suçun daha ağır (ya da daha hafif) cezayı gerektiren işleniş biçimi; ör. silahla yaralama, tasarlayarak öldürme. Önce temel suç, sonra nitelikli hâl uygulanır.", articles: ["TCK 82", "TCK 86"] },
  { id: "etkin-pismanlik", label: "Etkin pişmanlık", match: ["etkin pişmanlık"], short: "Kanunun yalnızca belirli suçlar için öngördüğü, failin zararı gidermesi ya da suçu bildirmesi gibi somut davranışlarına bağlı indirim. Duruşmada 'pişmanım' demek etkin pişmanlık değildir; o, takdiri indirimde tartılır.", articles: ["TCK 168", "TCK 269"] },
  { id: "gonullu-vazgecme", label: "Gönüllü vazgeçme", match: ["gönüllü vazgeçme", "gönüllü vazgeç"], short: "Fail, icra hareketlerinden kendi isteğiyle vazgeçer ya da kendi çabasıyla sonucu önlerse teşebbüsten cezalandırılmaz; o ana kadar oluşan ayrı suçtan sorumlu olur.", articles: ["TCK 36"] },
  { id: "tesebbus", label: "Teşebbüs", match: ["teşebbüs"], short: "Suçun elverişli hareketlerle icrasına başlanması ama failin elinde olmayan nedenlerle tamamlanamaması. Ceza indirilir; olası kastla teşebbüsün mümkün olup olmadığı tartışmalıdır.", articles: ["TCK 35"] },

  // İştirak ve içtima
  { id: "istirak", label: "Suça iştirak", match: ["iştirak"], short: "Bir suçun birden fazla kişi tarafından işlenmesi. Rol dağılımına göre müşterek faillik, azmettirme veya yardım etme söz konusu olur.", articles: ["TCK 37", "TCK 38", "TCK 39"] },
  { id: "musterek-fail", label: "Müşterek faillik", match: ["müşterek fail"], short: "Suçun icrasına hâkim olarak, fiili birlikte gerçekleştirmek. Her müşterek fail suçun tamamından sorumludur.", articles: ["TCK 37"] },
  { id: "azmettirme", label: "Azmettirme", match: ["azmettir"], short: "Suç işleme kararı olmayan birini bu karara getirmek. Azmettiren, işlenen suçun cezasıyla cezalandırılır.", articles: ["TCK 38"] },
  { id: "yardim-etme", label: "Yardım etme", match: ["yardım eden", "yardım etme"], short: "Suçun işlenmesini kolaylaştırmak (araç sağlamak, yol göstermek, cesaret vermek). Yardım edene indirimli ceza verilir; fiile hâkimiyet yoktur.", articles: ["TCK 39"] },
  { id: "zincirleme", label: "Zincirleme suç", match: ["zincirleme"], short: "Tek bir suç işleme kararıyla aynı suçun aynı kişiye karşı değişik zamanlarda birden fazla işlenmesi: tek ceza verilir, artırılır.", articles: ["TCK 43"] },
  { id: "fikri-ictima", label: "Fikri içtima", match: ["fikri içtima"], short: "Tek bir fiille birden fazla farklı suçun oluşması: en ağır cezayı gerektiren suçtan cezalandırılır.", articles: ["TCK 44"] },
  { id: "gercek-ictima", label: "Gerçek içtima", match: ["gerçek içtima"], short: "Ayrı fiillerle ayrı suçlar işlenmesi: her suç için ayrı ceza verilir.", articles: [] },

  // Yargılama
  { id: "susma-hakki", label: "Susma hakkı", match: ["susma hakkı", "susma hakkını"], short: "Şüpheli ve sanığın, yüklenen suç hakkında açıklama yapmama hakkı. Susmak ikrar sayılmaz ve sanığın aleyhine yorumlanamaz.", articles: ["CMK 147"] },
  { id: "ispat-yuku", label: "İspat yükü", match: ["ispat yükü"], short: "Ceza yargılamasında suçun ispatı iddia makamına (savcılığa) düşer; sanık masumiyetini ispatlamak zorunda değildir.", articles: [] },
  { id: "supheden-sanik", label: "Şüpheden sanık yararlanır", match: ["şüpheden sanık yararlanır", "şüpheden sanık"], short: "Mahkûmiyet şüpheden uzak, kesin delile dayanmalıdır. Giderilemeyen her şüphe sanığın lehine yorumlanır.", articles: ["CMK 223"] },
  { id: "beraat", label: "Beraat", match: ["beraat"], short: "Sanığın suçlu bulunmaması kararı; ör. fiilin sanık tarafından işlendiğinin sabit olmaması veya fiilin suç oluşturmaması. Hangi bente dayandığı gerekçede gösterilir.", articles: ["CMK 223"] },
  { id: "mahkumiyet", label: "Mahkûmiyet", match: ["mahkûmiyet", "mahkumiyet"], short: "Sanığın suçu işlediğinin sabit olduğu ve ceza verildiği hüküm.", articles: ["CMK 223"] },
  { id: "ikrar", label: "İkrar", match: ["ikrar"], short: "Sanığın suçlamayı kabul etmesi. Tek başına yeterli değildir; diğer delillerle doğrulanmalıdır. Mahkûmiyet için ikrar şart da değildir.", articles: [] },
  { id: "iddianame", label: "İddianame", match: ["iddianame"], short: "Savcılığın, yeterli şüphe varsa kamu davasını açtığı belge: olay, deliller, suç ve istenen maddeler yazılır.", articles: [] },
  { id: "mutalaa", label: "Esas hakkında mütalaa", match: ["mütalaa"], short: "Savcının yargılamanın sonunda, delillere göre sanığın mahkûmiyetini ya da beraatini talep ettiği görüşü.", articles: [] },
  { id: "son-soz", label: "Son söz", match: ["son söz"], short: "Hükümden hemen önce sanığa verilen son konuşma hakkı. Sanığın burada söyledikleri yargılama sürecindeki davranışı olarak takdiri indirimde tartılabilir.", articles: ["TCK 62"] },
  { id: "katilan", label: "Katılan", match: ["katılan"], short: "Suçtan zarar gören ve kamu davasına katılan kişi (mağdur ya da yakını). Kendi avukatıyla taleplerde bulunabilir.", articles: [] },
  { id: "mudafi", label: "Müdafi", match: ["müdafi"], short: "Şüpheli veya sanığın ceza yargılamasındaki avukatı. Müvekkilinin aleyhine beyanda bulunamaz ve mesleği gereği öğrendiği sırları saklar (TASLAK).", articles: [] },
  { id: "bilirkisi", label: "Bilirkişi", match: ["bilirkişi"], short: "Özel ve teknik bilgi gerektiren konularda (ör. adli tıp, kriminal inceleme) görüş bildiren uzman. Raporu hâkimi bağlamaz, delil olarak değerlendirilir.", articles: [] },
  { id: "bozma", label: "Bozma kararı", match: ["bozma kararı", "bozma"], short: "Yargıtay'ın, yerel mahkeme kararını hukuka aykırı bulup kaldırması. Dosya yeniden yargılama için yerel mahkemeye döner.", articles: [] },
  { id: "aleyhe-bozma", label: "Aleyhe bozma yasağı", match: ["aleyhe bozma"], short: "Hükmü yalnızca sanık (ya da onun lehine savcı) temyiz ettiyse, yeniden yargılamada sanığa önceki hükümden daha ağır ceza verilemez (kazanılmış hak).", articles: [] },
  { id: "sucustu", label: "Suçüstü", match: ["suçüstü"], short: "İşlenmekte olan ya da henüz işlenmiş suç. Suçüstü hâlinde herkes kişiyi geçici olarak yakalayabilir.", articles: ["CMK 90"] },

  // Somut kavramlar
  { id: "silah", label: "Silah", match: ["silahla"], short: "Ateşli silahlar ve bıçakların yanında, saldırı ve savunmada kullanılmaya elverişli başka şeyler de (çakı, tornavida, demir çubuk) kullanılışına göre silah sayılabilir.", articles: ["TCK 6", "TCK 86"] },
  { id: "basit-tibbi", label: "Basit tıbbi müdahale", match: ["basit tıbbi müdahale"], short: "Yaralanmanın pansuman gibi basit bir tıbbi müdahaleyle giderilebilir olup olmadığı; kasten yaralamada cezayı ve şikâyete bağlılığı etkiler.", articles: ["TCK 86"] },
  { id: "hayati-tehlike", label: "Hayati tehlike", match: ["hayati tehlike"], short: "Adli tıp raporunda yaralanmanın kişinin yaşamını tehlikeye soktuğunun belirtilmesi. Yaralamayı ağırlaştıran neticelerdendir; öldürme kastının tek başına delili değildir.", articles: ["TCK 87"] },
  { id: "tasarlama", label: "Tasarlama", match: ["tasarla"], short: "Suç işleme kararının önceden, soğukkanlılıkla alınıp bu kararda ısrar edilmesi. Kasten öldürmenin nitelikli hâlidir; anlık öfkeyle bağdaşmaz.", articles: ["TCK 82"] },
];

const ARTICLE_RE = /(?<![\p{L}\d])(TCK|CMK)\s*(?:m\.\s*)?(\d+)((?:\/\d+)?(?:-[a-zçğıöşü](?!\p{L}))?)/gu;

export type TermRef =
  | { kind: "term"; term: Term }
  | { kind: "article"; law: Law; no: string; raw: string; entry?: ArticleEntry };

export interface TermMatch {
  start: number;
  end: number;
  ref: TermRef;
}

const isLetter = (ch: string | undefined) => !!ch && /[\p{L}\d]/u.test(ch);

const STEMS = TERMS.flatMap((t) => t.match.map((m) => ({ stem: normalize(m), term: t }))).sort(
  (a, b) => b.stem.length - a.stem.length,
);

export function articleEntry(law: Law, no: string): ArticleEntry | undefined {
  return ARTICLES.find((a) => a.law === law && a.no === no);
}

/** "TCK 29" → madde kaydı */
export function articleByRef(ref: string): ArticleEntry | undefined {
  const m = ref.match(/^(TCK|CMK)\s+(\d+)/);
  return m ? articleEntry(m[1] as Law, m[2]) : undefined;
}

/** Bir maddeye bağlı terimler */
export function termsForArticle(law: Law, no: string): Term[] {
  return TERMS.filter((t) => t.articles?.includes(`${law} ${no}`));
}

/**
 * Metindeki terimleri ve madde atıflarını bulur. Çakışmayan, soldan sağa sıralı eşleşmeler döner.
 * Terim kelime başında başlamalı; sonuna Türkçe ek gelebilir ("tahrikin", "beraatini").
 */
export function findTerms(text: string): TermMatch[] {
  const found: TermMatch[] = [];
  for (const m of text.matchAll(ARTICLE_RE)) {
    const law = m[1] as Law;
    found.push({
      start: m.index!,
      end: m.index! + m[0].length,
      ref: { kind: "article", law, no: m[2], raw: m[0], entry: articleEntry(law, m[2]) },
    });
  }
  // normalize harf sayısını değiştirmez; indeksler orijinal metne denk gelir
  const norm = normalize(`x${text}x`).slice(1, -1);
  const taken = (s: number, e: number) => found.some((f) => s < f.end && e > f.start);
  for (const { stem, term } of STEMS) {
    let from = 0;
    for (let i = norm.indexOf(stem, from); i >= 0; i = norm.indexOf(stem, from)) {
      from = i + 1;
      if (isLetter(norm[i - 1])) continue;
      let end = i + stem.length;
      while (isLetter(text[end])) end++;
      if (!taken(i, end)) found.push({ start: i, end, ref: { kind: "term", term } });
    }
  }
  return found.sort((a, b) => a.start - b.start);
}

/** Metni düz parçalar ve eşleşmeler olarak böler (arayüz için). */
export function splitTerms(text: string): (string | (TermMatch & { text: string }))[] {
  const out: (string | (TermMatch & { text: string }))[] = [];
  let pos = 0;
  for (const m of findTerms(text)) {
    if (m.start > pos) out.push(text.slice(pos, m.start));
    out.push({ ...m, text: text.slice(m.start, m.end) });
    pos = m.end;
  }
  if (pos < text.length) out.push(text.slice(pos));
  return out;
}

/** Birden fazla metindeki benzersiz terim ve maddeler (ilk geçiş sırasıyla). */
export function uniqueRefs(texts: string[]): TermRef[] {
  const seen = new Map<string, TermRef>();
  for (const t of texts)
    for (const { ref } of findTerms(t)) {
      const key = refKey(ref);
      if (!seen.has(key)) seen.set(key, ref);
    }
  return [...seen.values()];
}

export const refKey = (r: TermRef) => (r.kind === "term" ? `t:${r.term.id}` : `a:${r.law}-${r.no}`);
