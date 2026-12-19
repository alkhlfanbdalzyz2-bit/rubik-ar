// Offline-first service worker. The version and file list below are filled in by build.mjs.
const VERSION = "__VERSION__";
const PRECACHE = __PRECACHE__;
const CACHE = "rubik-ar-" + VERSION;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE.map((u) => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("rubik-ar-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  const u = new URL(req.url);
  if (req.method !== "GET" || u.origin !== location.origin) return;
  if (req.mode === "navigate") {
    // network first, fall back to the cached app shell
    e.respondWith(fetch(req).then((r) => { const cl = r.clone(); caches.open(CACHE).then((c) => c.put("/", cl)); return r; }).catch(() => caches.match("/", { ignoreSearch: true })));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((r) => { if (r.ok) { const cl = r.clone(); caches.open(CACHE).then((c) => c.put(req, cl)); } return r; })));
});
