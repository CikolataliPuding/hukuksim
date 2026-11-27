# HukukSim — TCK Dava Simülasyonu

Hukuk öğrencileri için ceza hukuku simülasyonu. Öğrenci vaka dosyasını inceler, cezayı hesaplar ve yapay zekâya karşı savcı ya da müdafi olarak duruşmaya çıkar.

> ⚠️ Örnek vaka ve ceza hesaplama kuralları **taslaktır**. Hukukçu teyidi gerekir (aşağıdaki listeye bakın).

## Kurulum

```bash
npm install
cp .env.example .env.local   # ANTHROPIC_API_KEY ekleyin (yoksa demo modunda çalışır)
npm run dev                  # http://localhost:3000
npm test                     # kural motoru ve uydurma kontrolü testleri
```

API anahtarı yoksa uygulama **demo modunda** çalışır: duruşma ekranı açılır ama yapay zekâ yerine sabit bir cevap gelir. Ceza hesaplama atölyesi yapay zekâ kullanmadığı için tam çalışır.

## Klasör yapısı

```
data/cases/                  Vaka dosyaları (JSON) — hukukçunun doldurduğu şablon
src/lib/cases/schema.ts      Vaka formatı (zod şeması)
src/lib/cases/repository.ts  Vakaları okur; öğrenciye cevapları göstermeyen "public" sürüm üretir
src/lib/sentencing/engine.ts KURAL MOTORU — ceza hesaplama, TCK m.61 sıra kontrolü (YZ kullanmaz)
src/lib/trial/phases.ts      Duruşma aşamaları (oyun yöneticisi)
src/lib/trial/prompts.ts     Karakter, karşı taraf ve hâkim için YZ istemleri
src/lib/trial/guard.ts       Uydurma kontrolü: dosyada olmayan delile atıf reddedilir
src/app/api/trial            Duruşma API'si (YZ çağrısı + kontrol + 1 yeniden deneme)
src/app/api/sentencing/check Öğrencinin ceza hesabını kontrol eder
src/app/vaka/[id]            Vaka dosyası ekranı
src/app/durusma/[id]/[rol]   Duruşma ekranı (savci | mudafi)
src/app/hesaplama/[id]       Ceza hesaplama atölyesi
```

## Temel tasarım kuralları

1. **Ceza miktarına yapay zekâ karar vermez.** Hüküm aşamasındaki ceza `engine.ts`'den gelir.
2. **Yapay zekâ yalnızca vaka dosyasını kullanır.** `guard.ts` her yanıtı kontrol eder; dosyada olmayan delile atıf varsa yanıt reddedilir ve bir kez yeniden istenir.
3. **Cevaplar istemciye gönderilmez.** Öğrenci ekranına yalnızca `toPublicCase` çıktısı gider.

## Yeni vaka eklemek

`data/cases/` içine `kantin-kavgasi.json` biçiminde yeni bir dosya ekleyin. `npm test` dosyanın şemaya uygun olduğunu ve ceza adımlarının sırasını kontrol eder. Hukukçu onayından sonra `"verified": true` yapın.

## Hukukçu teyidi bekleyen noktalar

- [ ] `STEP_ORDER` (engine.ts) — TCK m.61 uygulama sırası
- [ ] Süre birimi varsayımı: 1 ay = 30 gün, 1 yıl = 12 ay; gün kesirlerinin atılması
- [ ] Kantin Kavgası: temel ceza, 86/2–86/3 ilişkisi, silahla işleme oranı, haksız tahrik ve takdiri indirim oranları
- [ ] Duruşma aşamalarının sırası ve adları (phases.ts)
- [ ] Puanlama ağırlıkları (nitelendirme 30, delil 25, gerekçe 25, ceza hesabı 20)

## Sonraki adımlar

- Daha fazla vaka (hedef: MVP için 10)
- Öğrenci girişi ve ilerleme kaydı (Supabase/Firebase)
- "Ya şöyle olsaydı?" modu (vaka dosyasındaki `variations` alanı hazır)
- Görsel roman katmanı (karakter portreleri, `emotion` alanı hazır)
