/* Service worker: guarda la app en el dispositivo para que funcione sin internet. */
const CACHE = "sostenibilidad-a214e77edf";
const FILES = ["./", "index.html", "manifest.webmanifest", "assets/img/energia.png", "assets/img/fsc.png", "assets/slides/uf1_01.webp", "assets/slides/uf1_02.webp", "assets/slides/uf1_03.webp", "assets/slides/uf1_04.webp", "assets/slides/uf1_05.webp", "assets/slides/uf1_06.webp", "assets/slides/uf1_07.webp", "assets/slides/uf1_08.webp", "assets/slides/uf1_09.webp", "assets/slides/uf1_10.webp", "assets/slides/uf1_11.webp", "assets/slides/uf2_01.webp", "assets/slides/uf2_02.webp", "assets/slides/uf2_03.webp", "assets/slides/uf2_04.webp", "assets/slides/uf2_05.webp", "assets/slides/uf2_06.webp", "assets/slides/uf2_07.webp", "assets/slides/uf2_08.webp", "assets/slides/uf2_09.webp", "assets/slides/uf3_01.webp", "assets/slides/uf3_02.webp", "assets/slides/uf3_03.webp", "assets/slides/uf3_04.webp", "assets/slides/uf3_05.webp", "assets/slides/uf3_06.webp", "assets/slides/uf3_07.webp", "assets/slides/uf3_08.webp", "assets/slides/uf3_09.webp", "assets/slides/uf3_10.webp", "assets/slides/uf4_01.webp", "assets/slides/uf4_02.webp", "assets/slides/uf4_03.webp", "assets/slides/uf4_04.webp", "assets/slides/uf4_05.webp", "assets/slides/uf4_06.webp", "assets/slides/uf4_07.webp", "assets/slides/uf4_08.webp", "assets/slides/uf4_09.webp", "assets/slides/uf4_10.webp", "assets/slides/uf4_11.webp", "assets/slides/uf4_12.webp", "assets/slides/uf5_01.webp", "assets/slides/uf5_02.webp", "assets/slides/uf5_03.webp", "assets/slides/uf5_04.webp", "assets/slides/uf5_05.webp", "assets/slides/uf5_06.webp", "assets/slides/uf5_07.webp", "assets/slides/uf5_08.webp", "assets/slides/uf6_01.webp", "assets/slides/uf6_02.webp", "assets/slides/uf6_03.webp", "assets/slides/uf6_04.webp", "assets/slides/uf6_05.webp", "assets/slides/uf6_06.webp", "assets/slides/uf6_07.webp", "assets/slides/uf6_08.webp", "assets/slides/uf6_09.webp", "assets/slides/uf6_10.webp", "icons/apple-touch-icon.png", "icons/favicon-32.png", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  if (req.url.endsWith("Preguntas_Sostenibilidad.html")) return;
  // Páginas: primero la red (para recibir actualizaciones); sin conexión, la copia guardada.
  if (req.mode === "navigate"){
    e.respondWith(fetch(req, {cache:"no-cache"}).then(res => {
      const copy = res.clone(); caches.open(CACHE).then(c => c.put("index.html", copy)); return res;
    }).catch(() => caches.match("index.html")));
    return;
  }
  // Resto (diapositivas, iconos…): primero la copia guardada.
  e.respondWith(caches.match(req, {ignoreSearch:true}).then(hit => hit || fetch(req).then(res => {
    if (res.ok){ const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  })));
});
