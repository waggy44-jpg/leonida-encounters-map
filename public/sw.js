const SHELL_CACHE = 'leonida-shell-v5';
const TILES_CACHE = 'leonida-tiles-v2';

const SCOPE = self.registration.scope;
const ROOT_URL = new URL('./', SCOPE).href;
const PRECACHE_URLS = [
  './',
  './manifest.json',
  './icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
].map((rel) => new URL(rel, SCOPE).href);

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) =>
        cache.addAll(
          PRECACHE_URLS.map((u) => new Request(u, { cache: 'no-cache' }))
        )
      )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== SHELL_CACHE && k !== TILES_CACHE)
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Map tiles: cache-first for fast mobile panning & offline use
  if (url.pathname.includes('/tiles/')) {
    event.respondWith(
      caches.open(TILES_CACHE).then(async (cache) => {
        const cached = await cache.match(req);
        if (cached) return cached;
        const response = await fetch(req);
        if (response.ok) {
          cache.put(req, response.clone());
        }
        return response;
      })
    );
    return;
  }

  // Navigations: network-first with offline shell fallback
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req.url, { cache: 'no-cache' })
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(SHELL_CACHE).then((c) => c.put(ROOT_URL, copy));
          }
          return response;
        })
        .catch(() => caches.match(ROOT_URL))
    );
    return;
  }

  // Static assets & bundles: stale-while-revalidate
  event.respondWith(
    caches.open(SHELL_CACHE).then(async (cache) => {
      const cached = await cache.match(req);
      const networkPromise = fetch(req)
        .then((response) => {
          if (response.ok) {
            cache.put(req, response.clone());
          }
          return response;
        })
        .catch(() => cached);
      return cached || networkPromise;
    })
  );
});
