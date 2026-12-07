// trend-shelf の Service Worker（MTH-140）。
//
// 方針
// - ページ（HTML）と React Router のデータ（*.data）は network-first。
//   毎朝の記事を追加してデプロイしたら、次に開いたときに必ず最新が出るようにする。
//   キャッシュはオフラインや通信エラーのときだけ使う。
// - ビルドで名前にハッシュが付く /assets/ は cache-first（中身が変わると名前も変わる）。
// - Cloudflare Access の裏に置くので、ログイン画面へのリダイレクトやエラー応答はキャッシュしない。
//   /cdn-cgi/（Access のログイン処理など）とほかのオリジン（Google Fonts など）には一切触れない。

const VERSION = "v1";
const PAGE_CACHE = `trend-shelf-pages-${VERSION}`;
const ASSET_CACHE = `trend-shelf-assets-${VERSION}`;
const CURRENT_CACHES = [PAGE_CACHE, ASSET_CACHE];
const MAX_PAGE_ENTRIES = 60;

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith("trend-shelf-") && !CURRENT_CACHES.includes(key))
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/cdn-cgi/")) return;

  if (url.pathname.startsWith("/assets/")) {
    event.respondWith(cacheFirst(request, event));
    return;
  }

  if (request.mode === "navigate" || url.pathname.endsWith(".data")) {
    event.respondWith(networkFirst(request, url, event));
  }
});

// Access のログイン画面へのリダイレクト（302 や opaqueredirect）やエラー応答は残さない
function isCacheable(response) {
  return response.ok && response.type === "basic" && !response.redirected;
}

async function networkFirst(request, url, event) {
  const key = url.pathname + url.search;
  try {
    const response = await fetch(request);
    if (isCacheable(response)) {
      const copy = response.clone();
      event.waitUntil(
        caches.open(PAGE_CACHE).then(async (cache) => {
          await cache.put(key, copy);
          await trimCache(cache, MAX_PAGE_ENTRIES);
        }),
      );
    }
    return response;
  } catch (error) {
    const cached = await caches.match(key, { cacheName: PAGE_CACHE });
    if (cached) return cached;
    throw error;
  }
}

async function cacheFirst(request, event) {
  const cached = await caches.match(request, { cacheName: ASSET_CACHE });
  if (cached) return cached;
  const response = await fetch(request);
  if (isCacheable(response)) {
    const copy = response.clone();
    event.waitUntil(caches.open(ASSET_CACHE).then((cache) => cache.put(request, copy)));
  }
  return response;
}

// 古いものから消して、ページのキャッシュを一定数に抑える
async function trimCache(cache, maxEntries) {
  const keys = await cache.keys();
  const excess = keys.length - maxEntries;
  for (let i = 0; i < excess; i += 1) {
    await cache.delete(keys[i]);
  }
}
