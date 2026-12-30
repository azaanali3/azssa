/* Big Bazaar — Lightweight Offline App Shell Service Worker */
const CACHE_NAME = 'big-bazaar-shell-v3';
const APP_SHELL = [
  '/',
  '/index.html',
  '/manifest.webmanifest?v=3',
  '/favicon-32x32.png?v=3',
  '/pwa-192x192.png?v=3',
  '/pwa-512x512.png?v=3',
  '/pwa-maskable-192x192.png?v=3',
  '/pwa-maskable-512x512.png?v=3',
  '/apple-touch-icon.png?v=3',
  '/assets/aistudio/Big_Bazaar_Luxury_Shopping_Logo_14c29abe.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(APP_SHELL.map((url) => cache.add(url)))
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
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Navigation requests: network-first with cached app shell fallback (including 404 -> /index.html)
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', copy));
            return response;
          }
          if (response && response.status === 404) {
            return caches.match('/index.html').then((cached) => cached || response);
          }
          return response;
        })
        .catch(() => caches.match('/index.html').then((cached) => cached || Response.error()))
    );
    return;
  }

  // Static app assets: stale-while-revalidate
  if (/\.(?:js|css|svg|png|jpg|jpeg|webp|woff2?|webmanifest|ico)$/i.test(url.pathname)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const networkFetch = fetch(request)
          .then((response) => {
            if (response && response.ok) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return response;
          })
          .catch(() => cached);
        return cached || networkFetch;
      })
    );
  }
});
