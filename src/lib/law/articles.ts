/**
 * TCK / CMK madde rehberi — oyunda geçen maddeler.
 *
 * ⚠️ Bu bir KANUN METNİ DEĞİLDİR: madde başlıkları ve oyundaki kullanımı anlatan kısa
 * özetlerdir (TASLAK — hukukçu teyidi gerekli). Ceza aralıkları bilerek yazılmadı;
 * tam ve güncel metin için her maddede resmî kaynağa (mevzuat.gov.tr) bağlantı verilir.
 */

export type Law = "TCK" | "CMK";

export interface ArticleEntry {
  law: Law;
  /** Madde numarası, ör. "86" */
  no: string;
  title: string;
  summary: string;
  /** Arama için ek anahtar kelimeler */
  keywords?: string[];
}

export const LAW_SOURCES: Record<Law, { name: string; url: string }> = {
  TCK: {
    name: "5237 sayılı Türk Ceza Kanunu",
    url: "https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=5237&MevzuatTur=1&MevzuatTertip=5",
  },
  CMK: {
    name: "5271 sayılı Ceza Muhakemesi Kanunu",
    url: "https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=5271&MevzuatTur=1&MevzuatTertip=5",
  },
};

export const ARTICLES: ArticleEntry[] = [
  { law: "TCK", no: "6", title: "Tanımlar", summary: "Kanundaki temel kavramları tanımlar. (f) bendi silahı tanımlar: fiilen saldırı ve savunmada kullanılmaya elverişli şeyler de silah sayılabilir (çakı, tornavida, demir çubuk tartışmaları).", keywords: ["silah", "6/1-f"] },
  { law: "TCK", no: "20", title: "Ceza sorumluluğunun şahsiliği", summary: "Ceza sorumluluğu şahsidir: kimse başkasının fiilinden dolayı sorumlu tutulamaz.", keywords: ["şahsilik"] },
  { law: "TCK", no: "3", title: "Adalet ve kanun önünde eşitlik ilkesi", summary: "Suç işleyen kişi hakkında, işlenen fiilin ağırlığıyla orantılı ceza ve güvenlik tedbirine hükmolunur (orantılılık). Ayrıca kimseye ayrıcalık tanınamaz.", keywords: ["orantılılık"] },
  { law: "TCK", no: "21", title: "Kast", summary: "Suçun kanuni tanımındaki unsurların bilerek ve istenerek gerçekleştirilmesi. İkinci fıkra olası kastı düzenler: sonucu öngörüp kabullenme.", keywords: ["olası kast", "doğrudan kast"] },
  { law: "TCK", no: "22", title: "Taksir", summary: "Dikkat ve özen yükümlülüğüne aykırılıkla, sonucu öngörmeden suçun işlenmesi; bilinçli taksirde sonuç öngörülür ama istenmez.", keywords: ["bilinçli taksir"] },
  { law: "TCK", no: "23", title: "Neticesi sebebiyle ağırlaşmış suç", summary: "Fiilin kastedilenden daha ağır ya da başka bir sonuç doğurması hâlinde failin bu sonuçtan sorumluluğu için en azından taksirle hareket etmesi gerekir." },
  { law: "TCK", no: "25", title: "Meşru savunma ve zorunluluk hâli", summary: "Gerçekleşen, gerçekleşmesi ya da tekrarı muhakkak olan haksız bir saldırıyı o anki durumla orantılı biçimde defetmek zorunluluğuyla işlenen fiilden dolayı ceza verilmez (25/1).", keywords: ["meşru müdafaa", "orantılılık"] },
  { law: "TCK", no: "26", title: "Hakkın kullanılması ve ilgilinin rızası", summary: "Hakkını kullanan kişiye ceza verilmez (26/1). Üzerinde mutlak tasarruf yetkisi bulunan bir hakla ilgili olarak, açıkladığı rızaya dayanılarak işlenen fiilden dolayı kimseye ceza verilmez (26/2).", keywords: ["rıza","hakkın kullanılması"] },
  { law: "TCK", no: "27", title: "Sınırın aşılması", summary: "Hukuka uygunluk nedenlerinde sınırın kastı olmaksızın aşılması; mazur görülebilir heyecan, korku veya telaştan kaynaklanıyorsa ceza verilmez (27/2)." },
  { law: "TCK", no: "29", title: "Haksız tahrik", summary: "Haksız bir fiilin oluşturduğu hiddet veya şiddetli elemin etkisi altında suç işleyen kişinin cezası indirilir. Müebbet dışındaki cezalarda indirim dörtte birden dörtte üçe kadardır.", keywords: ["tahrik", "indirim"] },
  { law: "TCK", no: "30", title: "Hata", summary: "Fiilin icrası sırasında suçun kanuni tanımındaki maddi unsurları bilmeyen kişi kasten hareket etmiş olmaz. Ceza sorumluluğunu kaldıran veya azaltan nedenlerin koşulları hakkında kaçınılmaz hataya düşen kişi bu hatasından yararlanır. Fıkra ayrıntıları için kanun metnine bakın (TASLAK).", keywords: ["hata","kişide hata"] },
  { law: "TCK", no: "31", title: "Yaş küçüklüğü", summary: "Fiili işlediği sırada belirli yaş gruplarındaki çocuklar için ceza sorumluluğu kaldırılır ya da ceza indirilir; ayırt etme gücü değerlendirilir.", keywords: ["çocuk", "suça sürüklenen çocuk"] },
  { law: "TCK", no: "35", title: "Suça teşebbüs", summary: "Kişinin işlemeyi kastettiği suçu elverişli hareketlerle doğrudan doğruya icraya başlayıp elinde olmayan nedenlerle tamamlayamaması; ceza indirilir.", keywords: ["teşebbüs"] },
  { law: "TCK", no: "36", title: "Gönüllü vazgeçme", summary: "Fail suçun icra hareketlerinden gönüllü vazgeçer ya da kendi çabasıyla sonucun gerçekleşmesini önlerse teşebbüsten cezalandırılmaz; tamamlanan kısım ayrı bir suç oluşturuyorsa o suçtan cezalandırılır.", keywords: ["vazgeçme"] },
  { law: "TCK", no: "37", title: "Faillik", summary: "Suçun kanuni tanımındaki fiili birlikte gerçekleştirenler müşterek fail olarak sorumludur; başkasını araç olarak kullanan da fail sayılır.", keywords: ["müşterek fail", "iştirak"] },
  { law: "TCK", no: "38", title: "Azmettirme", summary: "Başkasını suç işlemeye azmettiren kişi, işlenen suçun cezası ile cezalandırılır.", keywords: ["iştirak"] },
  { law: "TCK", no: "39", title: "Yardım etme", summary: "Suçun işlenmesine yardım eden kişi indirimli cezayla sorumlu tutulur (suç işlemeye teşvik, araç sağlama vb.).", keywords: ["iştirak", "yardım eden"] },
  { law: "TCK", no: "40", title: "Bağlılık kuralı", summary: "Suça iştirak için kasten ve hukuka aykırı bir fiilin varlığı yeterlidir; şeriklerin sorumluluğu failin fiiline bağlıdır.", keywords: ["iştirak"] },
  { law: "TCK", no: "43", title: "Zincirleme suç", summary: "Bir suç işleme kararının icrası kapsamında, aynı suçun değişik zamanlarda bir kişiye karşı birden fazla işlenmesi hâlinde tek ceza verilir ve artırılır. Farklı suçlar için uygulanmaz.", keywords: ["içtima"] },
  { law: "TCK", no: "44", title: "Fikri içtima", summary: "İşlediği bir fiil ile birden fazla farklı suçun oluşmasına sebebiyet veren kişi, bunlardan en ağır cezayı gerektiren suçtan cezalandırılır. Ayrı fiillerde uygulanmaz.", keywords: ["içtima"] },
  { law: "TCK", no: "61", title: "Cezanın belirlenmesi", summary: "Temel cezanın belirlenmesinde gözetilecek ölçütler ve artırım-indirim nedenlerinin uygulanma sırası. Kural motorunun adım sırası buna dayanır (TASLAK).", keywords: ["ceza hesabı", "sıra"] },
  { law: "TCK", no: "62", title: "Takdiri indirim nedenleri", summary: "Failin geçmişi, sosyal ilişkileri, fiilden sonraki ve yargılama sürecindeki davranışları, cezanın geleceğine etkisi gibi nedenlerle ceza altıda birine kadar indirilebilir; gerekçe gösterilir.", keywords: ["takdiri indirim"] },
  { law: "TCK", no: "66", title: "Dava zamanaşımı", summary: "Belirli süreler geçince kamu davası açılamaz ya da açılmış dava düşer. Süre, suçun kanundaki cezasına göre belirlenir; hesapta nitelikli hâller de dikkate alınır.", keywords: ["zamanaşımı"] },
  { law: "TCK", no: "73", title: "Soruşturması ve kovuşturması şikâyete bağlı suçlar", summary: "Bazı suçlarda soruşturma ve kovuşturma mağdurun şikâyetine bağlıdır; şikâyet süresi ve şikâyetten vazgeçme kuralları bu maddededir.", keywords: ["şikâyet","uzlaşma"] },
  { law: "TCK", no: "81", title: "Kasten öldürme", summary: "Bir insanı kasten öldüren kişi cezalandırılır. Öldürmeye teşebbüs tartışmalarında kastın tespiti; alet, hedef bölge, darbe sayısı, olay sonrası davranış birlikte değerlendirilir.", keywords: ["öldürme"] },
  { law: "TCK", no: "82", title: "Nitelikli hâller", summary: "Kasten öldürmenin nitelikli hâlleri; ör. tasarlayarak (a), üstsoy/altsoy/eş/kardeşe karşı (d), kendini savunamayacak kişiye karşı (e).", keywords: ["tasarlama", "öldürme"] },
  { law: "TCK", no: "83", title: "Kasten öldürmenin ihmali davranışla işlenmesi", summary: "Ölüme neden olan ihmali davranışın icrai davranışa eşdeğer olması hâli; garantörlük ve önleme imkânı tartışılır.", keywords: ["ihmal", "garantör"] },
  { law: "TCK", no: "85", title: "Taksirle öldürme", summary: "Taksirle bir insanın ölümüne neden olma.", keywords: ["taksir"] },
  { law: "TCK", no: "86", title: "Kasten yaralama", summary: "Bir başkasının vücuduna acı veren ya da sağlığının veya algılama yeteneğinin bozulmasına neden olan fiil. 86/2 basit tıbbi müdahaleyle giderilebilecek hafif yaralanma; 86/3 nitelikli hâller (ör. e bendi: silahla).", keywords: ["yaralama", "86/2", "86/3-e"] },
  { law: "TCK", no: "87", title: "Neticesi sebebiyle ağırlaşmış yaralama", summary: "Kasten yaralamanın hayati tehlike, kemik kırığı, organ işlevinin zayıflaması gibi ağır sonuçlar doğurması; 87/4 ölüm sonucu.", keywords: ["hayati tehlike", "kemik kırığı"] },
  { law: "TCK", no: "106", title: "Tehdit", summary: "Bir başkasını, kendisinin veya yakınının hayatına, vücut veya cinsel dokunulmazlığına ya da malvarlığına yönelik bir saldırı gerçekleştireceğinden bahisle tehdit etme.", keywords: ["tehdit"] },
  { law: "TCK", no: "89", title: "Taksirle yaralama", summary: "Taksirle başkasının vücuduna acı veren veya sağlığının ya da algılama yeteneğinin bozulmasına neden olma.", keywords: ["taksir","yaralama"] },
  { law: "TCK", no: "116", title: "Konut dokunulmazlığının ihlali", summary: "Bir kimsenin konutuna, konutunun eklentilerine rızası olmaksızın girme veya rıza ile girdikten sonra çıkmama.", keywords: ["konut"] },
  { law: "TCK", no: "129", title: "Haksız fiil nedeniyle veya karşılıklı hakaret", summary: "Hakaret suçunun haksız bir fiile tepki olarak ya da karşılıklı işlenmesi hâlinde cezanın indirilmesi veya hiç ceza verilmemesi imkânı. Yalnızca hakaret suçuna ilişkindir.", keywords: ["karşılıklı hakaret"] },
  { law: "TCK", no: "128", title: "İddia ve savunma dokunulmazlığı", summary: "Yargı mercileri önünde yapılan yazılı veya sözlü iddia ve savunmalar kapsamında, somut gerçeklere dayanan ve uyuşmazlıkla ilgili isnat ve değerlendirmeler cezalandırılmaz.", keywords: ["savunma dokunulmazlığı"] },
  { law: "TCK", no: "125", title: "Hakaret", summary: "Bir kimseye onur, şeref ve saygınlığını rencide edebilecek nitelikte somut bir fiil veya olgu isnat etme ya da sövme.", keywords: ["sövme","hakaret"] },
  { law: "TCK", no: "141", title: "Hırsızlık", summary: "Zilyedinin rızası olmadan başkasına ait taşınır bir malı, kendisine veya başkasına yarar sağlamak maksadıyla bulunduğu yerden alma.", keywords: ["hırsızlık"] },
  { law: "TCK", no: "142", title: "Nitelikli hırsızlık", summary: "Hırsızlığın nitelikli hâlleri; ör. bilişim sistemlerinin kullanılması suretiyle (142/2-e). Hangi bendin uygulanacağı olaya göre tartışılır.", keywords: ["bilişim yoluyla hırsızlık", "142/2-e"] },
  { law: "TCK", no: "148", title: "Yağma", summary: "Cebir veya tehdit kullanarak bir malı teslime veya alınmasına karşı koymamaya mecbur kılma. Cebir malın alınmasına yönelik olmalıdır.", keywords: ["gasp", "cebir"] },
  { law: "TCK", no: "149", title: "Nitelikli yağma", summary: "Yağmanın nitelikli hâlleri; ör. silahla işlenmesi. Önce temel yağma suçunun unsurları oluşmalıdır.", keywords: ["silahla yağma"] },
  { law: "TCK", no: "151", title: "Mala zarar verme", summary: "Başkasının taşınır veya taşınmaz malını kısmen veya tamamen yıkma, tahrip etme, yok etme, bozma, kullanılamaz hâle getirme veya kirletme.", keywords: ["kilit kırma"] },
  { law: "TCK", no: "157", title: "Dolandırıcılık", summary: "Hileli davranışlarla bir kimseyi aldatıp onun veya başkasının zararına olarak kendisine veya başkasına yarar sağlama. Hile bir insana yönelmelidir.", keywords: ["aldatma", "hile"] },
  { law: "TCK", no: "158", title: "Nitelikli dolandırıcılık", summary: "Dolandırıcılığın nitelikli hâlleri; ör. bankaların veya kredi kurumlarının araç olarak kullanılması (158/1-f). Bankanın yalnızca ödeme aracı olması yetmez.", keywords: ["158/1-f", "banka"] },
  { law: "TCK", no: "168", title: "Etkin pişmanlık", summary: "Bazı malvarlığı suçlarında failin zararı gidermesi hâlinde cezanın indirilmesi; zamanına göre indirim oranı değişir. Koşulları olaya göre değerlendirilir.", keywords: ["zararın giderilmesi"] },
  { law: "TCK", no: "220", title: "Suç işlemek amacıyla örgüt kurma", summary: "Örgüt kurma veya yönetme (220/1) ve örgüte üye olma (220/2) ayrı suçlardır. Örgüt; yapısı, üye sayısı ve araç-gereç bakımından amaç suçları işlemeye elverişli, süreklilik ve hiyerarşi gösteren bir yapıdır; kişi sayısı tek başına yetmez.", keywords: ["örgüt","220/1","220/2","iştirak"] },
  { law: "TCK", no: "188", title: "Uyuşturucu veya uyarıcı madde imal ve ticareti", summary: "İmal, ithal, ihraç ve ticaret hâllerini düzenler (ticaret 188/3). Suçun bir örgütün faaliyeti çerçevesinde işlenmesi cezayı artırır (188/5); oran için kanun metnine bakın (TASLAK).", keywords: ["uyuşturucu","188/3","188/5"] },
  { law: "TCK", no: "243", title: "Bilişim sistemine girme", summary: "Bir bilişim sisteminin bütününe veya bir kısmına hukuka aykırı olarak girme veya orada kalmaya devam etme.", keywords: ["bilişim"] },
  { law: "TCK", no: "244", title: "Sistemi engelleme, bozma, verileri yok etme veya değiştirme", summary: "Bilişim sisteminin işleyişini engelleme, bozma; verileri bozma, yok etme, değiştirme veya erişilmez kılma.", keywords: ["bilişim"] },
  { law: "TCK", no: "250", title: "İrtikap", summary: "Kamu görevlisinin görevinin sağladığı nüfuzu kötüye kullanarak birini kendisine veya başkasına yarar sağlamaya ya da vaatte bulunmaya icbar etmesi veya ikna etmesi. Fail kamu görevlisi olmalıdır.", keywords: ["irtikap","kamu görevlisi"] },
  { law: "TCK", no: "283", title: "Suçluyu kayırma", summary: "Suç işleyen bir kişiye araştırma, yakalanma, tutuklanma veya hükmün infazından kurtulması için imkân sağlama.", keywords: ["kayırma"] },
  { law: "TCK", no: "272", title: "Yalan tanıklık", summary: "Hukuka aykırı bir fiil nedeniyle soruşturma veya kovuşturma sırasında tanık olarak dinlenen kişinin gerçeğe aykırı beyanda bulunması. Sanığın kendi savunması bu suçu oluşturmaz.", keywords: ["yalan tanıklık"] },
  { law: "TCK", no: "271", title: "Suç uydurma", summary: "İşlenmediğini bildiği bir suçu yetkili makamlara işlenmiş gibi ihbar etme ya da soruşturma başlatılmasını sağlayacak şekilde bir suçun delil veya emarelerini uydurma.", keywords: ["suç uydurma"] },
  { law: "TCK", no: "270", title: "Suçu üstlenme", summary: "İşlenmediğini veya başkası tarafından işlendiğini bildiği bir suçu, yetkili makamlara gerçeğe aykırı olarak üstlenme.", keywords: ["suç üstlenme"] },
  { law: "TCK", no: "269", title: "Etkin pişmanlık (iftira)", summary: "İftira edenin, iftira ettiği kişi hakkında soruşturma veya kovuşturma başlamadan ya da hüküm verilmeden önce iftirasından dönmesi hâlinde cezanın indirilmesi. Oranlar ve zamanlama kanun metninden teyit edilmelidir (TASLAK).", keywords: ["etkin pişmanlık"] },
  { law: "TCK", no: "267", title: "İftira", summary: "İşlemediğini bildiği hâlde, hukuka aykırı bir fiil isnadıyla hakkında soruşturma başlatılmasını sağlamak amacıyla bir kimseyi yetkili makamlara ihbar etme veya şikâyette bulunma.", keywords: ["iftira"] },
  { law: "CMK", no: "90", title: "Yakalama", summary: "Suçüstü hâlinde herkesin kişiyi geçici olarak yakalama yetkisi. Hırsızı yakalamaya çalışmak haksız saldırı değildir.", keywords: ["suçüstü", "yakalama"] },
  { law: "CMK", no: "116", title: "Şüpheli ve sanığın aranması", summary: "Makul şüphe varsa şüpheli veya sanığın üstü, eşyası, konutu ve diğer yerleri; yakalanması ya da suç delillerinin elde edilmesi amacıyla aranabilir.", keywords: ["arama","makul şüphe"] },
  { law: "CMK", no: "119", title: "Arama kararı", summary: "Arama, hâkim kararıyla; gecikmesinde sakınca bulunan hâllerde Cumhuriyet savcısının, ona ulaşılamıyorsa kolluk amirinin yazılı emriyle yapılır. Karar ya da emirde aramanın nedeni, kişi veya yer ve süresi gösterilir.", keywords: ["arama kararı","yazılı emir"] },
  { law: "CMK", no: "147", title: "İfade ve sorgunun yapılış şekli", summary: "Şüpheli veya sanığa ifade/sorgu öncesinde hakları hatırlatılır: müdafi seçme, yüklenen suç hakkında açıklamada bulunmama (susma) hakkı, lehine delil toplanmasını isteme vb. (147/1-e: susma hakkı).", keywords: ["susma hakkı","sanık hakları"] },
  { law: "CMK", no: "150", title: "Müdafinin görevlendirilmesi", summary: "Şüpheli veya sanık müdafi seçmezse istemi hâlinde baro tarafından müdafi görevlendirilir. Alt sınırı beş yıldan fazla hapis cezasını gerektiren suçlarda (150/3) istem aranmaksızın müdafi görevlendirilmesi zorunludur.", keywords: ["zorunlu müdafi","müdafi"] },
  { law: "CMK", no: "135", title: "İletişimin tespiti, dinlenmesi ve kayda alınması", summary: "Kuvvetli şüphe sebebi ve başka suretle delil elde edilememesi hâlinde hâkim kararıyla (gecikmesinde sakınca varsa savcı kararıyla) yapılabilir; yalnızca kanunda sayılan suçlarda ve süre sınırına bağlıdır.", keywords: ["dinleme","iletişimin tespiti","delil"] },
  { law: "CMK", no: "160", title: "Suçun öğrenilmesi", summary: "Cumhuriyet savcısının maddi gerçeği araştırmak için şüphelinin lehine ve aleyhine delilleri toplama yükümlülüğü (160/2).", keywords: ["savcı", "lehe delil"] },
  { law: "CMK", no: "206", title: "Delillerin ortaya konulması ve reddi", summary: "Delil ikamesine ilişkin istemler, delil kanuna aykırı olarak elde edilmişse (206/2-a), karara etkisi yoksa ya da yalnızca uzatma amacı taşıyorsa reddedilir.", keywords: ["delil reddi","hukuka aykırı delil"] },
  { law: "CMK", no: "217", title: "Delillerin takdiri", summary: "Hâkim kararını yalnızca duruşmaya getirilmiş ve huzurunda tartışılmış delillere dayandırabilir; deliller vicdani kanaatle takdir edilir. Yüklenen suç hukuka uygun biçimde elde edilmiş her türlü delille ispat edilebilir (217/2).", keywords: ["delillerin takdiri","vicdani kanaat"] },
  { law: "CMK", no: "223", title: "Hüküm", summary: "Hüküm çeşitleri: beraat, ceza verilmesine yer olmadığı, mahkûmiyet vb. Beraat nedenleri ikinci fıkrada sayılır; hangi bendin uygulanacağı olaya göre belirlenir.", keywords: ["beraat", "şüpheden sanık yararlanır"] },
];

/** Türkçe büyük/küçük harf ve şapka farklarını yok sayan arama anahtarı. */
export function normalize(s: string): string {
  return s
    .toLocaleLowerCase("tr")
    .replace(/[âà]/g, "a")
    .replace(/[îì]/g, "i")
    .replace(/[ûù]/g, "u")
    .replace(/ı/g, "i")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .trim();
}

/**
 * Madde numarasıyla ("86", "86/2", "m.29", "cmk 223") ya da kelimeyle ("tahrik") arar.
 * Numara eşleşmesi önce gelir.
 */
export function searchArticles(query: string, list: ArticleEntry[] = ARTICLES): ArticleEntry[] {
  const q = normalize(query).replace(/^m\.?\s*/, "");
  if (!q) return list;
  const lawFilter = q.startsWith("cmk") ? "CMK" : q.startsWith("tck") ? "TCK" : null;
  const rest = q.replace(/^(cmk|tck)\s*/, "");
  const numMatch = rest.match(/^(\d+)/);
  const scored = list
    .filter((a) => !lawFilter || a.law === lawFilter)
    .map((a) => {
      let score = 0;
      if (numMatch && a.no === numMatch[1]) score += 100;
      const hay = normalize([a.title, a.summary, ...(a.keywords ?? [])].join(" "));
      if (!numMatch && rest && hay.includes(rest)) score += normalize(a.title).includes(rest) ? 20 : 10;
      if (!rest && lawFilter) score += 1;
      return { a, score };
    })
    .filter((x) => x.score > 0)
    .sort((x, y) => y.score - x.score || Number(x.a.no) - Number(y.a.no));
  return scored.map((x) => x.a);
}
