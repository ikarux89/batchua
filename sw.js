/* BatchUA Offline Service Worker — generated automatically on build */
const CACHE_NAME = "batchua-offline-48024e1f9d";
const FONT_CACHE = 'batchua-fonts-v1';
const PRECACHE_URLS = [
  "/",
  "/ada-title-ii-pdf-checker/",
  "/assets/index-B1oUxRET.js",
  "/assets/index-CwjOC_Fk.css",
  "/assets/jszip-CEv0xxYE.js",
  "/assets/pdf.worker.min-iDqQPrd3.mjs",
  "/assets/pdfjs-D7FhZtRO.js",
  "/assets/pdflib-C0wUlLDj.js",
  "/bulk-pdf-metadata-title-lang-fixer/",
  "/canvas-blackboard-pdf-accessibility-checker/",
  "/de/barrierefreie-pdf-pruefen-bfsg/",
  "/downloads/",
  "/en/eaa-pdf-benchmark/",
  "/es/accesibilidad-pdf-lote-eaa/",
  "/es/caso-practico-eaa/",
  "/favicon.svg",
  "/fr/accessibilite-pdf-lot-eaa/",
  "/icons/apple-touch-icon.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/index.html",
  "/it/accessibilita-pdf-batch-eaa/",
  "/mac-pdf-accessibility-checker/",
  "/manifest.webmanifest",
  "/nl/toegankelijkheid-pdf-controleren-eaa/",
  "/pac-2024-bulk-alternative/",
  "/scanned-pdf-ocr-accessibility-checker/"
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        cache.addAll(
          PRECACHE_URLS.map((url) => new Request(url, { cache: 'reload' }))
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith('batchua-') && k !== CACHE_NAME && k !== FONT_CACHE)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Never intercept API calls or analytics
  if (url.pathname.startsWith('/api/')) return;

  // Optional stale-while-revalidate caching for Google Fonts so typography also works offline
  if (url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com') {
    event.respondWith(
      caches.open(FONT_CACHE).then(async (cache) => {
        const cached = await cache.match(request, { ignoreVary: true });
        const networkPromise = fetch(request)
          .then((res) => {
            if (res && res.ok) cache.put(request, res.clone());
            return res;
          })
          .catch(() => null);
        return cached || (await networkPromise) || new Response('', { status: 504 });
      })
    );
    return;
  }

  // Ignore other cross-origin requests (Gumroad, Cloudflare Insights, etc.)
  if (url.origin !== self.location.origin) return;

  // Navigation requests: network-first with instant offline cache fallback
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok && !response.redirected) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE_NAME);
          const direct = await cache.match(request, { ignoreSearch: true, ignoreVary: true });
          if (direct) return direct;
          const trailing = url.pathname.endsWith('/') ? url.pathname : url.pathname + '/';
          const withSlash = await cache.match(trailing, { ignoreSearch: true, ignoreVary: true });
          if (withSlash) return withSlash;
          return (await cache.match('/index.html', { ignoreVary: true })) || (await cache.match('/', { ignoreVary: true }));
        })
    );
    return;
  }

  // Hashed Vite assets: cache-first (immutable)
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(request, { ignoreVary: true });
        if (cached) return cached;
        const response = await fetch(request);
        if (response && response.ok) {
          cache.put(request, response.clone());
        }
        return response;
      })
    );
    return;
  }

  // Other same-origin static files: stale-while-revalidate
  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(request, { ignoreSearch: true, ignoreVary: true });
      const networkFetch = fetch(request)
        .then((response) => {
          if (response && response.ok && !response.redirected) {
            cache.put(request, response.clone());
          }
          return response;
        })
        .catch(() => null);
      return cached || (await networkFetch) || new Response('Offline', { status: 503 });
    })
  );
});
