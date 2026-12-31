/* AntherOS service worker — offline app shell + runtime asset cache.
 * Paths are resolved relative to the worker scope so the same file works at
 * the domain root and on a GitHub Pages project sub-path. */
const CACHE_PREFIX = 'antheros-shell-';
const CACHE_NAME = `${CACHE_PREFIX}v1`;
const scopeUrl = new URL(self.registration.scope);
const absolute = (path) => new URL(path, scopeUrl).href;
const SHELL_URL = absolute('./');
/* Replaced at build time with every hashed file in dist/assets (including
 * lazy-loaded route chunks) so client-side routes work offline too. */
const BUILD_ASSETS = [];
const PRECACHE_EXTRA = [
  'manifest.webmanifest',
  'favicon-32.png',
  'apple-touch-icon.png',
  'pwa-192.png',
  'pwa-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const shellResponse = await fetch(SHELL_URL, { cache: 'reload' });
        if (shellResponse.ok) {
          const html = await shellResponse.clone().text();
          await cache.put(SHELL_URL, shellResponse);
          const assetUrls = [...html.matchAll(/(?:src|href)="([^"]+)"/g)]
            .map((match) => {
              try {
                return new URL(match[1], SHELL_URL);
              } catch {
                return null;
              }
            })
            .filter(
              (url) =>
                url &&
                url.origin === scopeUrl.origin &&
                (url.pathname.includes('/assets/') ||
                  /\.(?:css|js|png|jpe?g|webp|avif|svg|ico|woff2?)$/.test(url.pathname)),
            )
            .map((url) => url.href);
          await Promise.allSettled(
            [...new Set(assetUrls)].map(async (url) => {
              const response = await fetch(url, { cache: 'reload' });
              if (response.ok) await cache.put(url, response);
            }),
          );
        }
      } catch {
        /* installing offline? the runtime cache will fill in on next visit */
      }
      await Promise.allSettled(
        BUILD_ASSETS.map(async (path) => {
          const url = absolute(`./${path}`);
          // ignoreVary: static hosts (including vite preview) add `Vary: Origin`,
          // while precache fetches and module-script fetches differ by Origin.
          if (await cache.match(url, { ignoreVary: true })) return;
          const response = await fetch(url, { cache: 'reload' });
          if (response.ok) await cache.put(url, response);
        }),
      );
      await Promise.allSettled(
        PRECACHE_EXTRA.map(async (path) => {
          const url = absolute(path);
          const response = await fetch(url);
          if (response.ok) await cache.put(url, response);
        }),
      );
      // Do not skipWaiting automatically: the page shows an update toast and
      // posts SKIP_WAITING when the visitor chooses to refresh.
    })(),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== scopeUrl.origin) return;

  // Page navigations: network first (fresh HTML + route meta), cached shell
  // or previously visited route second when offline.
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          if (response && response.ok) {
            const cache = await caches.open(CACHE_NAME);
            await cache.put(request, response.clone());
          }
          return response;
        } catch {
          const cache = await caches.open(CACHE_NAME);
          const cached =
            (await cache.match(request, { ignoreSearch: true, ignoreVary: true })) ||
            (await cache.match(SHELL_URL, { ignoreVary: true }));
          return (
            cached ||
            new Response(
              '<!doctype html><meta charset="utf-8"><title>Offline — AntherOS</title><body style="background:#000;color:#cbd5e1;font-family:system-ui;padding:2rem"><h1>You are offline</h1><p>Reconnect to load AntherOS.</p></body>',
              { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
            )
          );
        }
      })(),
    );
    return;
  }

  // Static assets (hashed JS/CSS, images, icons): cache-first with runtime fill.
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request, { ignoreVary: true });
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response && response.ok && response.type === 'basic') {
          await cache.put(request, response.clone());
        }
        return response;
      } catch {
        return new Response('', { status: 504, statusText: 'Offline' });
      }
    })(),
  );
});
