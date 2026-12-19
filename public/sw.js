/* FarmaGuinea · Service Worker (PWA: offline + instalable) */
const CACHE = 'fg-cache-v18';
const PUBLIC_CATALOG_CACHE = 'fg-public-catalog-v1';
const PUBLIC_NAVIGATION_TIMEOUT_MS = 4000;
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
        const allUrls = [...REQUIRED_SHELL, ...OPTIONAL_SHELL];
        await Promise.allSettled(
          allUrls.map(async (u) => {
            try {
              const res = await fetch(new Request(u, { cache: 'reload' }));
              if (res.ok) await c.put(u, res);
            } catch (err) {
              console.warn('[SW] Error al cachear:', u, err);
            }
          })
        );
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

async function navigate(req, url) {
  // Si el navegador está en una ruta /api/..., devolvemos la vista offline HTML
  if (url.pathname.startsWith('/api/')) {
    const offlineView = await caches.match('/offline.html', { ignoreSearch: true });
    if (offlineView) return offlineView;
  }

  const isPublicCatalog = /^\/(?:(?:medicamentos|farmacias)(?:\/.*)?)?$/.test(url.pathname);
  let timeout;
  const controller = new AbortController();
  try {
    if (!isPublicCatalog) return await fetch(req);
    return await Promise.race([
      fetch(req, { signal: controller.signal }),
      new Promise((resolve, reject) => {
        timeout = setTimeout(() => {
          controller.abort();
          reject(new Error('Navigation timed out'));
        }, PUBLIC_NAVIGATION_TIMEOUT_MS);
      }),
    ]);
  } catch (error) {
    const fallbackPath = url.pathname === '/panel/stock' ? '/inventory-offline.html' : '/offline.html';
    const cachedPage = await caches.match(fallbackPath, { ignoreSearch: true });
    if (cachedPage) return cachedPage;
    return new Response('<!DOCTYPE html><meta charset="utf-8"><title>Sin conexión</title><p>Sin conexión. Abre la aplicación con red al menos una vez.</p>', {
      status: 503,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  } finally {
    clearTimeout(timeout);
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // 1. Navegaciones (siempre antes que /api/ para evitar pantallas JSON en crudo)
  if (req.mode === 'navigate') {
    event.respondWith(navigate(req, url));
    return;
  }

  // 2. Peticiones internas de datos (fetch desde JS)
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(fetch(req));
    return;
  }

  // 3. Estáticos: caché primero (ignorando ?v=)
  if (/\.(css|js|png|svg|jpg|jpeg|webp|woff2?)$/i.test(url.pathname)) {
    event.respondWith(
      caches.match(req, { ignoreSearch: true }).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res.status === 200 && !res.redirected) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(url.pathname, copy)).catch(() => {});
          }
          return res;
        }).catch(() => new Response('', { status: 504 }));
      })
    );
    return;
  }

  event.respondWith(fetch(req).catch(() => caches.match(req, { ignoreSearch: true })));
});

self.addEventListener('push', (event) => {
  let data;
  try {
    data = event.data ? event.data.json() : {};
  } catch (error) {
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
