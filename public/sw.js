/*
 * HukukSim service worker — bağımlılıksız, küçük önbellek.
 * - /_next/static ve simgeler: önce önbellek (dosya adları sürümlü, değişmez).
 * - Sayfalar: önce ağ, ağ yoksa önbellekteki son sürüm; o da yoksa çevrimdışı sayfası.
 * Duruşma tamamen tarayıcıda çalıştığı için bir kez açılan vaka internetsiz de oynanır.
 * Sürüm değişince eski önbellekler silinir.
 */
const VERSION = "hs-v1";
const STATIC = `${VERSION}-static`;
const PAGES = `${VERSION}-pages`;
const PRECACHE = ["/", "/kanun", "/icons/icon-192.png", "/icons/mark.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(PAGES)
      .then((c) => c.addAll(PRECACHE))
      .catch(() => {})
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const OFFLINE_HTML = `<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Çevrimdışı — HukukSim</title><body style="font-family:system-ui,sans-serif;background:#f4efe3;color:#1d2433;padding:24px;line-height:1.5">
<h1 style="font-family:Georgia,serif">İnternet bağlantısı yok</h1>
<p>Bu sayfa henüz cihazınıza kaydedilmedi. Daha önce açtığınız vakalar internetsiz de açılır; bağlantı gelince yeniden deneyin.</p>
<p><a href="/" style="color:#1f2a44">Dosya dolabına dön</a></p></body></html>`;

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Yapay zekâlı duruşma API'si ve analiz uçları önbelleğe alınmaz
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/_vercel/")) return;

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches.open(STATIC).then(async (c) => {
        const hit = await c.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) c.put(req, res.clone());
        return res;
      }),
    );
    return;
  }

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) caches.open(PAGES).then((c) => c.put(req, res.clone()));
          return res;
        })
        .catch(async () => (await caches.match(req)) ?? new Response(OFFLINE_HTML, { headers: { "Content-Type": "text/html; charset=utf-8" } })),
    );
  }
});
