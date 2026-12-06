const CACHE_PREFIX = 'anatoflow-field-manual-';
const RAW_BUILD_TOKEN = '__BUILD_' + 'HASH__';
const BUILD_HASH = '__BUILD_HASH__';
const CACHE_NAME = CACHE_PREFIX + (BUILD_HASH === RAW_BUILD_TOKEN ? 'v1' : BUILD_HASH);

const CORE_PRECACHE_URLS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icon.svg',
  '/apple-touch-icon.png',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
];

const ASSET_PRECACHE_URLS = [
  /* __PRECACHE_ASSETS__ */
];

const PRECACHE_URLS = Array.from(
  new Set([...CORE_PRECACHE_URLS, ...ASSET_PRECACHE_URLS])
);

const CACHEABLE_EXTENSIONS = [
  '.js',
  '.css',
  '.woff2',
  '.woff',
  '.svg',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.webmanifest',
  '.json',
];

function isCacheableResponse(response) {
  return Boolean(response && response.ok && response.type === 'basic');
}

function isStaticAssetPath(pathname) {
  if (pathname.startsWith('/assets/')) return true;
  const lower = pathname.toLowerCase();
  return CACHEABLE_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // Never intercept or cache cross-origin requests or same-origin /api/* endpoints.
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) {
    return;
  }

  // Network-first for document navigations with offline fallback to cached /index.html.
  if (event.request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        try {
          const networkResponse = await fetch(event.request);
          if (isCacheableResponse(networkResponse)) {
            await cache.put('/index.html', networkResponse.clone()).catch(() => {});
          }
          return networkResponse;
        } catch {
          return (
            (await cache.match('/index.html', { ignoreVary: true })) ||
            (await cache.match('/', { ignoreVary: true })) ||
            Response.error()
          );
        }
      })()
    );
    return;
  }

  if (isStaticAssetPath(url.pathname)) {
    const cachePromise = caches.open(CACHE_NAME);

    // Content-hashed Vite /assets/* entries: cache-first (ignoring Vary: Origin mismatch).
    if (url.pathname.startsWith('/assets/')) {
      event.respondWith(
        cachePromise.then(async (cache) => {
          const cachedResponse = await cache.match(event.request, { ignoreVary: true });
          if (cachedResponse) {
            return cachedResponse;
          }
          try {
            const networkResponse = await fetch(event.request);
            if (isCacheableResponse(networkResponse)) {
              await cache.put(event.request, networkResponse.clone()).catch(() => {});
            }
            return networkResponse;
          } catch {
            return Response.error();
          }
        })
      );
      return;
    }

    // Other same-origin static assets: stale-while-revalidate with synchronous event.waitUntil.
    const networkUpdatePromise = (async () => {
      try {
        const [cache, networkResponse] = await Promise.all([
          cachePromise,
          fetch(event.request),
        ]);
        if (isCacheableResponse(networkResponse)) {
          await cache.put(event.request, networkResponse.clone()).catch(() => {});
        }
        return networkResponse;
      } catch {
        return null;
      }
    })();

    event.waitUntil(networkUpdatePromise);
    event.respondWith(
      cachePromise.then(async (cache) => {
        const cachedResponse = await cache.match(event.request, { ignoreVary: true });
        if (cachedResponse) {
          return cachedResponse;
        }
        const networkResponse = await networkUpdatePromise;
        return networkResponse || Response.error();
      })
    );
  }
});
