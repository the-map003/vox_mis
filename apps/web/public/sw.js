/* Minimal service worker — install prompt only. Do not cache Next.js build output. */
const CACHE_NAME = 'vox-mis-v2';

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api')) return;
  // Always fetch fresh JS/CSS from the server (critical after each deploy).
  if (url.pathname.startsWith('/_next/')) return;

  event.respondWith(fetch(event.request).catch(() => caches.match(event.request)));
});
