/* FarmaGuinea · Service Worker (PWA: offline + instalable) */
const CACHE = 'fg-cache-v61';
const PUBLIC_CATALOG_CACHE = 'fg-public-catalog-v2';
const LEGACY_PUBLIC_CATALOG_CACHE = 'fg-public-catalog-v1';
const PUBLIC_PAGE_CACHE = 'fg-public-pages-v2';
const LEGACY_PUBLIC_PAGE_CACHE = 'fg-public-pages-v1';
const PUBLIC_NAVIGATION_TIMEOUT_MS = 7000;
const REQUIRED_SHELL = [
  '/js/audience.js',
  '/js/offline-catalog.js',
  '/js/offline-page.js',
  '/js/areas.js',
  '/js/catalog-search.js',
  '/inventory-offline.html',
  '/inventory-widget.html',
  '/js/inventory.js',
  '/js/barcode-parser.js',
  '/vendor/html5-qrcode/html5-qrcode.min.js',
  '/css/styles.css',
  '/css/admin-panel.css',
  '/js/admin-console.js',
  '/css/pharmacy-stock-ux-v1.css',
  '/css/pharmacy-tour.css',
  '/js/pharmacy-tour.js',
  '/brand-wordmark.jpg',
];
const OPTIONAL_SHELL = [
  '/js/app.js',
  '/manifest.json',
  '/favicon.svg',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-maskable-512.png',
  '/apple-touch-icon.png',
  '/favicon-32.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then(async (c) => {
        const assets = [...new Set([...REQUIRED_SHELL, ...OPTIONAL_SHELL])];
        const results = await Promise.allSettled(assets.map(async (url) => {
          const response = await fetch(new Request(url, { cache: 'reload' }));
          if (!response.ok || response.redirected) throw new Error(`HTTP ${response.status || 'redirect'}: ${url}`);
          await c.put(url, response);
        }));
        results.forEach((result, index) => {
          if (result.status === 'rejected') console.warn('[SW] Recurso no cacheado; la instalación continúa:', assets[index], result.reason);
        });
        try {
          const home = await fetch(new Request('/', { cache: 'reload', credentials: 'omit' }));
          if (home.ok && !home.redirected && (home.headers.get('Content-Type') || '').includes('text/html')) {
            await (await caches.open(PUBLIC_PAGE_CACHE)).put('/', home);
          }
        } catch (error) {
          console.warn('[SW] La home se guardará al abrirla con conexión:', error);
        }
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) =>
        (k.startsWith('fg-cache-') && k !== CACHE && k !== PUBLIC_CATALOG_CACHE) ||
        k === LEGACY_PUBLIC_CATALOG_CACHE || k === LEGACY_PUBLIC_PAGE_CACHE
      ).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function navigate(req, url) {
  const isPublicCatalog = url.pathname === '/ubicacion' || /^\/(?:(?:medicamentos|farmacias)(?:\/.*)?)?$/.test(url.pathname);
  let timeout;
  const controller = new AbortController();
  try {
    if (!isPublicCatalog) return await fetch(req);
    const response = await Promise.race([
      fetch(req, { signal: controller.signal }),
      new Promise((resolve, reject) => {
        timeout = setTimeout(() => {
          controller.abort();
          reject(new Error('Navigation timed out'));
        }, PUBLIC_NAVIGATION_TIMEOUT_MS);
      }),
    ]);
    return response;
  } catch (error) {
    if (isPublicCatalog) {
      const home = await caches.match('/', { cacheName: PUBLIC_PAGE_CACHE, ignoreVary: true });
      if (home) return home;
      return new Response('Conéctate una vez para preparar la consulta sin conexión.', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }
    if (url.pathname === '/panel/stock') {
      const inventory = await caches.match('/inventory-offline.html', { ignoreVary: true });
      if (inventory) return inventory;
    }
    return new Response('Sin conexión. Vuelve a intentarlo cuando tengas red.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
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

  if (url.pathname.startsWith('/api/')) {
    event.respondWith(fetch(req));
    return;
  }

  // Las páginas dependen de la sesión; fuera de línea solo se muestra la página genérica.
  if (req.mode === 'navigate') {
    event.respondWith(navigate(req, url));
    return;
  }

  // El buscador y el inventario deben usar el código publicado cuando hay conexión y conservarlo para offline.
  if (['/js/catalog-search.js', '/js/offline-page.js', '/js/inventory.js', '/inventory-widget.html', '/css/pharmacy-stock-ux-v1.css'].includes(url.pathname)) {
    event.respondWith(
      fetch(req).then((res) => {
        if (res.ok && !res.redirected) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(['/js/offline-page.js', '/js/catalog-search.js'].includes(url.pathname) ? url.pathname : req, copy)).catch(() => {});
        }
        return res;
      }).catch(async () => {
        return await caches.match(req, { ignoreSearch: true, ignoreVary: true }) ||
          new Response('', { status: 504 });
      })
    );
    return;
  }

  // Otros estáticos: caché primero.
  if (/\.(css|js|png|svg|jpg|jpeg|webp|woff2?)$/i.test(url.pathname)) {
    event.respondWith(
      caches.match(req, { ignoreSearch: true, ignoreVary: true }).then((cached) => cached || fetch(req).then((res) => {
        if (res.status === 200 && !res.redirected) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy))
            .catch((error) => console.warn('No se pudo guardar el recurso sin conexión.', error));
        }
        return res;
      }))
    );
    return;
  }

  // Resto (API, etc.): red primero, caché como respaldo.
  event.respondWith(fetch(req).catch(() => caches.match(req, { ignoreSearch: true, ignoreVary: true })));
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
