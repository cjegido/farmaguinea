// El número de versión se sustituye en cada publicación (ver vite.config.js), así
// los usuarios reciben siempre la versión nueva y se borran las cachés antiguas.
const VERSION = 'farmaguinea-__BUILD_VERSION__';
const SHELL = `${VERSION}-shell`;
const ASSETS = `${VERSION}-assets`;
const MAX_ASSETS = 60;
const PRECACHE = ['/', '/manifest.json', '/icon-192.png', '/icon-512.png', '/favicon.svg'];

// Caché de estáticos limitada: al pasar del máximo se borran las entradas más antiguas.
async function limitarCache(cache, maximo) {
  const claves = await cache.keys();
  if (claves.length <= maximo) return;
  await Promise.all(claves.slice(0, claves.length - maximo).map((clave) => cache.delete(clave)));
}

self.addEventListener('install', (event) => {
  // La version nueva toma el control sin esperar: la pagina la aplica sola.
  self.skipWaiting();
  event.waitUntil(
    caches.open(SHELL)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => caches.open(SHELL).then((cache) => limitarCache(cache, MAX_ASSETS)))
      .catch(() => {})
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

// La página avisa cuando hay una versión nueva lista para activar.
self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api') || url.pathname.startsWith('/functions')) return;
  // El propio service worker nunca se cachea: si no, no llegarían las versiones nuevas.
  if (url.pathname === '/sw.js') return;

  // Navegación: red primero (datos frescos) y copia en caché para abrir sin conexión.
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const res = await fetch(req);
        const cache = await caches.open(SHELL);
        cache.put('/', res.clone());
        return res;
      } catch {
        const cache = await caches.open(SHELL);
        return (await cache.match('/')) || (await cache.match(req)) || Response.error();
      }
    })());
    return;
  }

  // Estáticos (JS, CSS, iconos, imágenes): caché primero, luego red.
  event.respondWith((async () => {
    const cache = await caches.open(ASSETS);
    const hit = await cache.match(req);
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res.ok && /\.(js|css|png|svg|jpe?g|webp|woff2?|ico)$/.test(url.pathname)) {
        await cache.put(req, res.clone());
        await limitarCache(cache, MAX_ASSETS);
      }
      return res;
    } catch {
      return (await caches.match(req)) || Response.error();
    }
  })());
});
