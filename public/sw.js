/* FarmaGuinea Â· Service Worker (PWA: offline + instalable) */
const CACHE = 'fg-cache-v20';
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
        // Estos recursos son imprescindibles para abrir la consulta sin conexión.
        await Promise.all(REQUIRED_SHELL.map(async (url) => {
          const response = await fetch(new Request(url, { cache: 'reload' }));
          if (!response.ok) throw new Error('No se pudo precargar el recurso offline: ' + url);
          await c.put(url, response);
        }));
        // Los recursos opcionales no deben impedir la instalación.
        await Promise.allSettled(OPTIONAL_SHELL.map(async (url) => {
          const response = await fetch(new Request(url, { cache: 'reload' }));
          if (response.ok) await c.put(url, response);
        }));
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
    const fallbackPath = url.pathname === '/panel/stock'
      ? '/inventory-offline.html'
      : '/offline.html';

    const cachedPage = await caches.match(fallbackPath, { ignoreSearch: true });
    if (cachedPage) return cachedPage;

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

  // 3. EstÃ¡ticos: cachÃ© primero (ignorando ?v=)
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

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // Las APIs siempre intentan ir a la red.
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(fetch(req));
    return;
  }

  // Las páginas públicas usan la copia offline si falla la red.
  if (req.mode === 'navigate') {
    event.respondWith(navigate(req, url));
    return;
  }

  // Recursos estáticos: caché primero.
  if (/\.(css|js|png|svg|jpg|jpeg|webp|woff2?)$/i.test(url.pathname)) {
    event.respondWith(
      caches.match(req, { ignoreSearch: true }).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res.status === 200 && !res.redirected) {
            const copy = res.clone();
            caches.open(CACHE)
              .then((c) => c.put(url.pathname, copy))
              .catch(() => {});
          }
          return res;
        }).catch(() => new Response('', { status: 504 }));
      })
    );
    return;
  }

  event.respondWith(fetch(req).catch(() => caches.match(req, { ignoreSearch: true })));
});
