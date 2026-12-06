// Offline-Speicher für die Finanzen-App.
// Holt die App wenn möglich frisch aus dem Internet (für Updates),
// sonst aus dem Speicher auf dem Handy. Deine Daten berührt diese Datei nicht.
const CACHE = "finanzen-v1";
const FILES = ["./", "./index.html", "./icon.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  if (new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(
    new Promise((resolve) => {
      let done = false;
      const fromCache = () =>
        caches.match(e.request, { ignoreSearch: true })
          .then((r) => r || caches.match("./index.html"))
          .then((r) => { if (!done && r) { done = true; resolve(r); } return r; });
      // Bei schlechtem Empfang nach 3 Sekunden die gespeicherte Version zeigen
      const timer = setTimeout(fromCache, 3000);
      fetch(e.request)
        .then((res) => {
          clearTimeout(timer);
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(e.request, copy));
          }
          if (!done) { done = true; resolve(res); }
        })
        .catch(() => {
          clearTimeout(timer);
          fromCache().then((r) => {
            if (!done) { done = true; resolve(r || new Response("Offline", { status: 503 })); }
          });
        });
    })
  );
});
