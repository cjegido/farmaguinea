/* FarmaGuinea · Service Worker (PWA: offline + instalable) */
const CACHE = 'fg-cache-v12';
const PUBLIC_CATALOG_CACHE = 'fg-public-catalog-v1';
const REQUIRED_SHELL = [
  '/offline.html',
  '/js/offline-catalog.js',
  '/js/offline-page.js',
  '/js/catalog-search.js',
  '/inventory-offline.html',
  '/inventory-widget.html',
  '/js/inventory.js',
  '/js/barcode-parser.js',
  '/vendor/html5-qrcode/html5-qrcode.min.js',
  '/css/styles.css',
];
const OPTIONAL_SHELL = [
  '/js/app.js',
  '/manifest.json',
  '/favicon.svg',
  '/icon-192.png',
  '/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then(async (c) => {
        await Promise.all(REQUIRED_SHELL.map((u) => c.add(new Request(u, { cache: 'reload' }))));
        await Promise.allSettled(OPTIONAL_SHELL.map((u) => c.add(new Request(u, { cache: 'reload' }))));
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('fg-cache-') && k !== CACHE && k !== PUBLIC_CATALOG_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  if (url.pathname.startsWith('/api/')) {
    event.respondWith(fetch(req));
    return;
  }

  // Las páginas dependen de la sesión; fuera de línea solo se muestra la página genérica.
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).catch(() => caches.match(url.pathname === '/panel/stock' ? '/inventory-offline.html' : '/offline.html')));
    return;
  }

  // Estáticos con URL versionada (?v=): caché primero.
  if (/\.(css|js|png|svg|jpg|jpeg|webp|woff2?)$/i.test(url.pathname)) {
    event.respondWith(
      caches.match(req).then((cached) => cached || fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        return res;
      }).catch(() => cached))
    );
    return;
  }

  // Resto (API, etc.): red primero, caché como respaldo.
  event.respondWith(fetch(req).catch(() => caches.match(req)));
});

self.addEventListener('push', (event) => {
  let data;
  try {
    data = event.data ? event.data.json() : {};
  } catch (error) {
    console.error('Invalid push notification payload', error);
    data = { title: 'FarmaGuinea', body: 'Hay novedades de una farmacia.', url: '/' };
  }
  event.waitUntil(self.registration.showNotification(data.title || 'FarmaGuinea', {
    body: data.body || 'Hay novedades de una farmacia que sigues.',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    data: { url: data.url || '/' },
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL(event.notification.data && event.notification.data.url || '/', self.location.origin);
  if (target.origin !== self.location.origin) target.href = self.location.origin + '/';
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
    const client = clients.find((item) => new URL(item.url).href === target.href);
    return client ? client.focus() : self.clients.openWindow(target.href);
  }));
});
