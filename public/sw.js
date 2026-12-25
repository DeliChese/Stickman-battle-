// Stickman Battle lightweight production Service Worker.
// Purpose: fast repeat loads on zero-install Web devices without ever serving stale HTML.
const CACHE_STATIC = 'sb-static-v1';
const CACHE_MEDIA = 'sb-media-v1';
const MAX_MEDIA_ENTRIES = 60;

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== CACHE_STATIC && k !== CACHE_MEDIA)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

async function trimCache(cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length <= maxEntries) return;
  const excess = keys.length - maxEntries;
  await Promise.all(keys.slice(0, excess).map((k) => cache.delete(k)));
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch {
    return;
  }

  // Only cache same-origin game assets; never interfere with Supabase, APIs, or WebSockets.
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes('/api/') || url.pathname.includes('/ws/')) return;
  if (req.headers.has('range')) return;

  // HTML navigations & manifest: network-first so updates land immediately.
  if (
    req.mode === 'navigate' ||
    url.pathname.endsWith('.html') ||
    url.pathname.endsWith('.webmanifest') ||
    url.pathname.endsWith('/sw.js')
  ) {
    event.respondWith(
      fetch(req).catch(() => caches.match(req))
    );
    return;
  }

  // Hashed Vite bundles & icons: cache-first (immutable).
  if (url.pathname.includes('/assets/')) {
    event.respondWith(
      caches.open(CACHE_STATIC).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok && res.type === 'basic') {
          void cache.put(req, res.clone());
        }
        return res;
      })
    );
    return;
  }

  // Lazy media (SFX/BGM/backgrounds): stale-while-revalidate with bounded cache size.
  if (
    url.pathname.includes('/audio/') ||
    url.pathname.includes('/backgrounds/') ||
    url.pathname.includes('/vfx/') ||
    url.pathname.endsWith('.png') ||
    url.pathname.endsWith('.svg')
  ) {
    event.respondWith(
      caches.open(CACHE_MEDIA).then(async (cache) => {
        const hit = await cache.match(req);
        const networkPromise = fetch(req)
          .then((res) => {
            if (res.ok && res.type === 'basic') {
              void cache.put(req, res.clone()).then(() => trimCache(CACHE_MEDIA, MAX_MEDIA_ENTRIES));
            }
            return res;
          })
          .catch(() => hit);
        return hit || networkPromise;
      })
    );
  }
});
