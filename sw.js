/* 럭노트 · LuckNote — Service Worker
 * 정적 핵심 파일은 프리캐시하고, 요청은 Network-First로 처리한다.
 * (최신 배포가 항상 우선, 네트워크가 없으면 캐시로 폴백)
 */
const VERSION = "lucknote-v5-2026-12-13";
const STATIC_CACHE = `ln-static-${VERSION}`;
const RUNTIME_CACHE = `ln-runtime-${VERSION}`;

const PRECACHE = [
  "/",
  "/manifest.webmanifest",
  "/assets/site-v2.js",
  "/assets/icon-192.png",
  "/assets/icon-512.png",
  "/assets/icon-180.png",
  "/assets/icon-32.png",
  "/index.html",
  "/types.html",
  "/luck-2026.html",
  "/zodiac-2027.html",
  "/tojeong-2027.html",
  "/tarot-today.html",
  "/synergy-2027.html",
  "/calendar-2027.html",
  "/game-2048.html",
  "/game-defense.html",
  "/game-block.html",
  "/about.html",
  "/privacy.html"
];

/* ------------------------------------------------------------ install */
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(STATIC_CACHE);
      // 하나가 실패해도 설치는 계속되도록 개별적으로 담는다.
      await Promise.all(
        PRECACHE.map((url) =>
          cache.add(new Request(url, { cache: "reload" })).catch(() => null)
        )
      );
      await self.skipWaiting();
    })()
  );
});

/* ------------------------------------------------------------ activate */
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => !k.endsWith(VERSION))
          .map((k) => caches.delete(k))
      );
      if (self.registration.navigationPreload) {
        try { await self.registration.navigationPreload.disable(); } catch (e) { /* 무시 */ }
      }
      await self.clients.claim();
    })()
  );
});

/* ------------------------------------------------------------ fetch */
async function networkFirst(request) {
  const cache = await caches.open(RUNTIME_CACHE);
  try {
    const response = await fetch(request);
    if (response && response.ok && response.type !== "opaque") {
      cache.put(request, response.clone());
    }
    return response;
  } catch (err) {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) { return cached; }
    const staticHit = await caches.match(request, { ignoreSearch: true });
    if (staticHit) { return staticHit; }
    if (request.mode === "navigate") {
      const fallback =
        (await caches.match("/index.html")) || (await caches.match("/"));
      if (fallback) { return fallback; }
    }
    throw err;
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") { return; }

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) { return; }
  if (url.pathname === "/sw.js") { return; }

  event.respondWith(networkFirst(request));
});

/* ------------------------------------------------------------ message */
self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING" || (event.data && event.data.type === "SKIP_WAITING")) {
    self.skipWaiting();
  }
});
