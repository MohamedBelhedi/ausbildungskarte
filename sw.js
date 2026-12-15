/**
 * Service Worker – macht die Karte offline nutzbar.
 * Alle App-Dateien kommen aus dem Zwischenspeicher. Bei einer neuen Version
 * CACHE hochzählen: dann werden die Dateien neu geladen.
 * Die Daten der Fahrschüler liegen nicht hier, sondern im localStorage.
 */
const CACHE = "ausbildungskarte-v8";
const DATEIEN = [
  "./", "./index.html", "./style.css", "./karte.js", "./pin.js", "./pdf.js", "./app.js", "./manifest.webmanifest",
  "./impressum.html", "./datenschutz.html",
  "./icons/icon-192.png", "./icons/icon-512.png", "./icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(DATEIEN)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("ausbildungskarte-") && k !== CACHE)
        .map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((treffer) => {
      if (treffer) return treffer;
      return fetch(request).catch(() =>
        request.mode === "navigate" ? caches.match("./index.html") : Response.error());
    })
  );
});
