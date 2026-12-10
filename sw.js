// Quicklog DDH - service worker: guarda la app en el celular para usarla sin internet.
// Para publicar una versión nueva, cambia el número de CACHE.
const CACHE = "quicklog-v5";
const ARCHIVOS = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./icon-512-maskable.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Cache first: responde con lo guardado (rápido y sin señal) y, si hay internet, lo actualiza en segundo plano.
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;

  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(hit => {
      const actualizar = fetch(e.request).then(res => {
        if (res && res.ok) {
          const copia = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copia));
        }
        return res;
      });
      if (hit) {
        e.waitUntil(actualizar.catch(() => {}));
        return hit;
      }
      // Sin copia guardada: probar la red y, si falla, abrir la app.
      return actualizar.catch(() => caches.match("./index.html"));
    })
  );
});
