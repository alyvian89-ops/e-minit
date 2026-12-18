const CACHE_NAME = 'e-minit-pwa-v1';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  const req = event.request;
  // Jangan cache permintaan POST atau panggilan Google Apps Script
  if (req.method !== 'GET' || req.url.includes('script.google.com')) {
    return;
  }

  event.respondWith(
    caches.match(req).then(cached => {
      const networkFetch = fetch(req).then(res => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(req, clone));
        }
        return res;
      }).catch(() => cached);

      // Untuk navigasi halaman, cuba rangkaian dahulu supaya sentiasa terkini, fallback ke cache jika offline
      if (req.mode === 'navigate') {
        return networkFetch.then(res => res || caches.match('./index.html'));
      }
      return cached || networkFetch;
    })
  );
});
