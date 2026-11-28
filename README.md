# HukukSim — TCK Dava Simülasyonu

Hukuk öğrencileri için Türk Ceza Kanunu odaklı, oyunlaştırılmış bir dava simülasyonu. Öğrenci bir vaka dosyasını inceler, delilleri etiketler, olayı adım adım nitelendirir, cezayı hesaplar ve savcı ya da müdafi olarak duruşma salonuna çıkar.

> ⚠️ **Eğitim amaçlı bir yazılım projesidir.** Vakalar gerçek Yargıtay kararlarından esinlenmiş kurgusal olaylardır ve yapay zekâ desteğiyle hazırlanmıştır. Hukuki içerik henüz bir hukukçu tarafından onaylanmamıştır; madde, oran ve ceza bilgileri hata içerebilir. Hukuki danışmanlık yerine geçmez.

<p>
  <img src="docs/ekran-goruntuleri/telefon-1-dosya-dolabi.png" alt="Dosya dolabı" width="200">
  <img src="docs/ekran-goruntuleri/telefon-4-durusma-itiraz.png" alt="Duruşma salonu" width="200">
  <img src="docs/ekran-goruntuleri/telefon-9-nitelendirme-sihirbazi.png" alt="Nitelendirme sihirbazı" width="200">
  <img src="docs/ekran-goruntuleri/telefon-7-yargitay-ne-dedi.png" alt="Yargıtay ne dedi?" width="200">
</p>

## İçindekiler

- [Özellikler](#özellikler)
- [Vakalar](#vakalar)
- [Kurulum](#kurulum)
- [Komutlar](#komutlar)
- [Proje yapısı](#proje-yapısı)
- [Temel tasarım kuralları](#temel-tasarım-kuralları)
- [Yeni vaka eklemek](#yeni-vaka-eklemek)
- [Yayına alma](#yayına-alma)
- [Yol haritası](#yol-haritası)

## Özellikler

| Ekran | Ne yapar |
| --- | --- |
| **Dosya dolabı** | Vakalar seviyeye göre üç çekmecede durur. Kartta konu etiketleri, tahmini süre ve en yüksek puan görünür. Seviye 2 ve 3, bir önceki seviyede başarıya ulaşınca açılır. |
| **Soruşturma masası** | Olay (özet / tam metin), zaman çizelgesi, delil kartları ve karakter kartları. Deliller "önemli", "sanık lehine" ve "aleyhine" diye etiketlenir; notlar duruşmada da açık kalır. |
| **Nitelendirme sihirbazı** | Fiil → kast/taksir → hukuka uygunluk → kusur → suç tipi. Her adımda bir seçim yapılır ve bir delille gerekçelendirilir. |
| **Duruşma salonu** | Görsel roman tarzı, seçenek tabanlı duruşma. "İtiraz!" ve "Delil sun" anları, hâkimin tepkileri, doğru soruyla açılan gizli sahneler. |
| **Ceza şeridi** | Temel ceza ve artırım/indirim blokları. Her bloğun altında o anki süre görünür; TCK m.61 sırası bozulursa blok kırmızıya döner. |
| **Karne** | Ölçüt bazında puan, her yanlış seçeneğin açıklaması ve "Yargıtay ne dedi?" bölümü: öğrencinin sonucu, gerçek kararla ve karşı oyla yan yana. |
| **Madde rehberi** | Oyunda geçen TCK ve CMK maddelerinin başlıkları, kısa açıklamaları ve resmî metne bağlantı. |

Geri bildirimin zamanı seviyeye göre değişir: seviye 1'de her seçimden sonra tam açıklama gelir, seviye 2'de kısa bir değerlendirme, seviye 3'te ise yalnızca hüküm ekranında. Arayüz telefon, tablet ve masaüstü için tasarlandı; açık ve koyu temayı destekler.

## Vakalar

15 vaka var, hepsi **taslak** (`verified: false`). Her biri Yargıtay kararlarından esinlenmiş kurgusal bir olaydır; isim, yer ve tarihler değiştirilmiştir.

| Seviye | Vakalar |
| --- | --- |
| 1 · Başlangıç | Kantin Kavgası, Arsadaki Çanta, Demir Çubuk |
| 2 · Orta | Omuzdaki Kurşun, Miras Kavgası, Araç Başında Bıçak, Buluşmadaki Silahlar, Kapıdaki Bıçak, Sahte İade E-postası |
| 3 · İleri | Market Önünde, Yangın Gecesi, Sahte İtiraf, Sahte Sanık, Hedefi Gösteren Sürücü, Marketin Önündeki Gece |

Hukukçu teyidi bekleyen noktaların tam listesi `CLAUDE.md` dosyasındadır.

## Kurulum

Gereksinim: Node.js 20 veya üstü.

```bash
npm install
cp .env.example .env.local   # isteğe bağlı
npm run dev                  # http://localhost:3000
```

Çekirdek oyun (vakalar, sihirbaz, duruşma, ceza şeridi) **hiçbir ortam değişkeni gerektirmez**.

| Değişken | Gerekli mi | Açıklama |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | Hayır | Yalnızca deneysel yapay zekâlı serbest duruşma (`/serbest/...`) için. Boşsa örnek cevaplar döner. |
| `HUKUKSIM_MODEL` | Hayır | Serbest duruşmada kullanılacak model. |

API anahtarı yalnızca sunucuda kullanılır, asla koda ya da commit'e yazılmaz.

## Komutlar

| Komut | Ne yapar |
| --- | --- |
| `npm run dev` | Geliştirme sunucusu (http://localhost:3000) |
| `npm test` | Testler: kural motoru, vaka şeması, senaryo doğrulama, çeldirici dengesi, sihirbaz, madde arama |
| `npm run build` | Üretim derlemesi; bütün vaka dosyaları burada doğrulanır, hatalı dosya derlemeyi durdurur |
| `npm run lint` | Kod denetimi |

Bir işi bitirmeden önce `npm test` ve `npm run build` geçmelidir.

## Proje yapısı

```
data/cases/<vaka-id>/
  vaka.json             olay, deliller, karakterler, nitelendirme, ceza, zaman çizelgesi, karar özeti
  savci.json            savcı duruşma senaryosu
  mudafi.json           müdafi duruşma senaryosu
  nitelendirme.json     nitelendirme sihirbazı

src/lib/
  cases/schema.ts       vaka formatı (zod şeması)
  cases/load.ts         vaka klasörlerini okur ve doğrular
  sentencing/engine.ts  KURAL MOTORU: ceza hesabı ve TCK m.61 sıra kontrolü (yapay zekâ kullanmaz)
  trial/scenario.ts     seçenekli duruşma motoru, puanlama, senaryo doğrulama
  wizard.ts             nitelendirme sihirbazı mantığı
  progress.ts           ilerleme, seviye kilitleri, tahmini süre
  law/articles.ts       madde rehberi verisi ve arama

src/app/
  page.tsx              dosya dolabı (ana sayfa)
  vaka/[id]             soruşturma masası
  nitelendirme/[id]     nitelendirme sihirbazı
  durusma/[id]/[rol]    duruşma salonu (savci | mudafi)
  hesaplama/[id]        ceza şeridi
  kanun                 madde rehberi
  serbest/[id]/[rol]    deneysel yapay zekâlı serbest duruşma
```

## Temel tasarım kuralları

1. **Çekirdek oyun yapay zekâsızdır.** Öğrenci metin yazmaz; seçenek seçer ve delil sunar. Böylece oyun ücretsiz, tutarlı ve hukuken denetlenebilir kalır.
2. **Ceza miktarını her zaman kural motoru hesaplar.** Hiçbir yerde ceza elle ya da yapay zekâyla yazılmaz. Motorun hesaplayamadığı durumlarda (birden fazla suç, müebbet, beraat) ceza gösterilmez.
3. **Hukuki doğruluk önce gelir.** Emin olunmayan her madde, oran ya da yorum `TASLAK — hukukçu teyidi gerekli` notuyla işaretlenir. `verified: true` yalnızca hukukçu onayıyla yapılır.
4. **Çeldiriciler testle korunur.** Her soruda 4 seçenek vardır. Seçenek uzunlukları dengelidir ve doğru cevap uzunluğundan tahmin edilemez; yanlış seçenekler de madde ya da delil gösterir. Seçenekler ekranda karıştırılır.
5. **Kişisel veri kullanılmaz.** Gerçek isim, yer ve tarih yoktur (KVKK). Esinlenilen kararın künyesi `source` ve `ruling` alanlarında tutulur.

> Not: Seçenekli duruşma tamamen tarayıcıda çalıştığı için cevaplar istemci paketinde görülebilir. Pilot aşaması için bilerek kabul edildi.

## Yeni vaka eklemek

1. `data/cases/<vaka-id>/` klasörünü açın; klasör adı, `vaka.json` içindeki `id` ile aynı olmalı.
2. `vaka.json`, `savci.json`, `mudafi.json` ve isteğe bağlı olarak `nitelendirme.json` dosyalarını mevcut bir vakayı örnek alarak yazın. Biçimin ayrıntıları `CLAUDE.md` dosyasında anlatılıyor.
3. `npm test` çalıştırın. Testler kırık delil ve sahne bağlantılarını, ulaşılamayan sahneleri, döngüleri ve dengesiz çeldiricileri yakalar.
4. `npm run build` ile derlemenin geçtiğini doğrulayın.

## Yayına alma

Proje [Vercel](https://vercel.com) üzerinde yayınlanmak üzere hazırlandı:

1. Vercel'de bu GitHub reposunu içe aktarın; Next.js ayarları otomatik gelir.
2. İsteğe bağlı olarak `ANTHROPIC_API_KEY` ortam değişkenini ekleyin.
3. Bundan sonra `main` dalına yapılan her `git push` siteyi otomatik günceller; her pull request için ayrı bir önizleme adresi oluşur.

GitHub Pages bu proje için uygun değildir: Pages yalnızca statik dosya sunar, projedeki sunucu rotaları (ceza kontrolü, serbest duruşma) orada çalışmaz.

## Yol haritası

- [x] Seçenekli duruşma, 15 kurgusal vaka
- [x] Dosya dolabı, soruşturma masası, nitelendirme sihirbazı, ceza şeridi, madde rehberi
- [ ] Vercel'de yayın
- [ ] Hukukçu teyidi (vakalar, oranlar, madde özetleri)
- [ ] Kural motorunun birden fazla suç ve müebbet hesaplarına genişletilmesi
- [ ] Öğrenci girişi ve hoca paneli
- [ ] Kotalı yapay zekâlı serbest duruşma
- [ ] 10–20 öğrenciyle pilot
