const CACHE_NAME = 'kp3-static-v3';
const ASSETS = [
  './',
  './index.html',
  './offline.html',
  './manifest.json',
  './css/style.css',
  './js/config.js',
  './js/demo.js',
  './js/app.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable.png'
];

// Beberapa hosting (mis. Cloudflare) mengalihkan /index.html -> /. Respons hasil redirect
// tidak boleh dipakai untuk navigasi, jadi simpan salinan bersihnya.
const clean = res => res && res.redirected
  ? res.blob().then(b => new Response(b, { status: res.status, statusText: res.statusText, headers: res.headers }))
  : Promise.resolve(res);

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => Promise.all(ASSETS.map(u =>
        fetch(u, { cache: 'reload' }).then(clean).then(res => {
          if (!res.ok) throw new Error('Gagal cache ' + u);
          return cache.put(u, res);
        })
      )))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then(res => {
          if (res.ok && !res.redirected) { const clone = res.clone(); caches.open(CACHE_NAME).then(c => c.put(req, clone)); }
          return res;
        })
        .catch(() => caches.match('./').then(r => r || caches.match('./index.html')).then(r => r || caches.match('./offline.html')))
    );
    return;
  }

  // Kode aplikasi (JS/CSS/JSON): utamakan jaringan agar pembaruan langsung terpakai, cache sebagai cadangan offline
  if (/\.(js|css|json)$/.test(url.pathname)) {
    event.respondWith(
      fetch(req)
        .then(res => {
          if (res && res.ok) { const clone = res.clone(); caches.open(CACHE_NAME).then(c => c.put(req, clone)); }
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(cached => {
      if (cached) {
        fetch(req).then(res => {
          if (res && res.ok) caches.open(CACHE_NAME).then(c => c.put(req, res));
        }).catch(() => {});
        return cached;
      }
      return fetch(req).then(res => {
        if (res && res.ok) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(req, clone));
        }
        return res;
      }).catch(() => caches.match('./offline.html'));
    })
  );
});
