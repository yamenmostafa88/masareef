const CACHE_NAME = 'masareef-app-v5';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon.svg',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
      .then(() => self.clients.matchAll({ type: 'window' }))
      .then((clients) => {
        // One-time reload of already-open pages so stale cache-first pages from older SW versions get replaced
        clients.forEach((client) => {
          if (client.url && client.url.indexOf('masareef') !== -1) client.navigate(client.url);
        });
      })
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Never intercept APK downloads or file downloads: let the browser/network handle them directly
  if (url.pathname.endsWith('.apk') || req.destination === '' || req.destination === 'document' && url.pathname !== '/masareef/' && !url.pathname.endsWith('/index.html')) {
    return;
  }

  // Network-first for the remote sync API (do not cache failures)
  if (url.origin.includes('textdb.dev')) {
    event.respondWith(fetch(req));
    return;
  }

  // Network-first for HTML navigations so updates appear immediately; fallback to cached shell offline
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy)).catch(() => {});
        }
        return res;
      }).catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Cache-first for static assets, only caching successful (200) basic responses
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      });
    })
  );
});