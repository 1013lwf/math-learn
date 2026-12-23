// 数学乐园 · 边学边玩 —— 离线缓存（网络优先，失败时回退缓存；更新后不会卡在旧版本）
const CACHE_NAME = "math-learn-v6";
const ASSETS = [
  "./",
  "./index.html",
  "./style.css?v=6",
  "./chapters.js?v=6",
  "./exam-bank.js?v=6",
  "./app.js?v=6",
  "./exam.js?v=6",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./apple-touch-icon.png",
  "./games/fraction/index.html",
  "./games/fraction/style.css",
  "./games/fraction/ga-kernel.js",
  "./games/fraction/rules.js",
  "./games/fraction/sfx.js",
  "./games/fraction/scene.js",
  "./games/fraction/shell.js"
];

function isAppShell(request) {
  const url = new URL(request.url);
  if (request.mode === "navigate" || request.destination === "document") return true;
  if (request.destination === "script" || request.destination === "style") return true;
  return /\.(?:html|js|css|json)$/i.test(url.pathname) || url.pathname.endsWith("/");
}

function networkFetch(request) {
  if (isAppShell(request)) {
    return fetch(request.url, { cache: "no-store", credentials: "same-origin" });
  }
  return fetch(request);
}

function putCache(request, response) {
  if (!response || !response.ok) return;
  const copy = response.clone();
  caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
}

function matchCached(request) {
  return caches.match(request).then((hit) => hit || caches.match(request, { ignoreSearch: true }));
}

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.indexOf("math-learn-") === 0 && k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("message", (e) => {
  if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    networkFetch(e.request).then((resp) => {
      putCache(e.request, resp);
      return resp;
    }).catch(() =>
      matchCached(e.request).then((cached) => cached || caches.match("./index.html", { ignoreSearch: true }))
    )
  );
});
