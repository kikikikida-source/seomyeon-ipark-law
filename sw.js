/* 서면아이파크 관리규약 법전 서비스워커 — 오프라인에서도 법전이 열리도록 자산·데이터를 캐시 */
const VERSION = 'smip-v1-107';
const CACHE = VERSION;
const DATA_URL = './data/smip-law.json?v=101';
const ASSETS = [
  './',
  './index.html',
  './css/app.css?v=18',
  './js/app.js?v=17',
  './manifest.json',
  DATA_URL,
  './assets/ipark-logo.png?v=3',
  './assets/icon-64.png?v=3',
  './assets/icon-192.png?v=3',
  './assets/icon-512.png?v=3',
  './assets/icon-maskable-192.png?v=3',
  './assets/icon-maskable-512.png?v=3',
  './assets/apple-touch-icon.png?v=3'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.all(ASSETS.map((url) => cache.add(new Request(url, { cache: 'reload' })).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.indexOf('smip-') === 0 && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.endsWith('/data/smip-law.json')) {
    event.respondWith(
      caches.match(DATA_URL).then((hit) => {
        if (hit) return hit;
        return fetch(req).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(DATA_URL, copy));
          }
          return res;
        });
      })
    );
    return;
  }

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put('./index.html', copy));
        }
        return res;
      }).catch(() => caches.match('./index.html'))
    );
    return;
  }

  if (url.pathname.endsWith('/manifest.json')) {
    event.respondWith(
      fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      }).catch(() => caches.match(req))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((hit) => {
      const net = fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
