(function () {
  'use strict';
  const cacheName = 'fg-public-catalog-v1';
  const catalogUrl = '/api/offline-catalog';
  const maxAge = 3 * 24 * 60 * 60 * 1000;
  const fetchedAtHeader = 'X-FG-Fetched-At';
  let syncing;

  function valid(data) {
    return data && Number.isFinite(Date.parse(data.updatedAt)) &&
      Array.isArray(data.medications) && Array.isArray(data.pharmacies) &&
      Array.isArray(data.cities) && Array.isArray(data.symptoms) && Array.isArray(data.availability);
  }

  async function readSaved() {
    if (!window.caches) throw new Error('El navegador no permite guardar la copia sin conexión.');
    const cache = await caches.open(cacheName);
    const response = await cache.match(catalogUrl);
    if (!response) return null;
    const data = await response.json();
    if (!valid(data)) throw new Error('La copia sin conexión está dañada. Conéctate para actualizarla.');
    const headerTime = Number(response.headers && response.headers.get(fetchedAtHeader));
    const fetchedAt = Number.isFinite(headerTime) && headerTime > 0
      ? headerTime
      : Date.parse(data.updatedAt); // Compatibilidad con copias anteriores a esta versión.
    return { data, fetchedAt };
  }

  function isFresh(saved) {
    if (!saved || !Number.isFinite(saved.fetchedAt)) return false;
    const age = Date.now() - saved.fetchedAt;
    return age >= 0 && age < maxAge;
  }

  async function load() {
    const saved = await readSaved();
    if (!saved) return null;
    if (!isFresh(saved)) {
      throw new Error('La copia guardada tiene más de 3 días. Conéctate para actualizarla.');
    }
    return saved.data;
  }

  async function sync(force) {
    if (syncing) return syncing;
    syncing = (async () => {
      if (!window.caches) throw new Error('El navegador no permite guardar la copia sin conexión.');
      if (!force) {
        let saved;
        try { saved = await readSaved(); }
        catch (error) { console.warn('No se pudo leer la copia anterior; se intentará actualizar.', error); }
        if (isFresh(saved)) return saved.data;
      }
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      let response, data, body;
      try {
        response = await fetch(catalogUrl, { credentials: 'omit', cache: 'no-store', signal: controller.signal });
        if (!response.ok) throw new Error('El servidor no pudo actualizar la copia sin conexión.');
        body = await response.text();
        data = JSON.parse(body);
      } finally { clearTimeout(timeout); }
      if (!valid(data)) throw new Error('El servidor devolvió una copia sin conexión no válida.');
      const cache = await caches.open(cacheName);
      await cache.put(catalogUrl, new Response(body, {
        status: 200,
        headers: {
          'Content-Type': response.headers.get('Content-Type') || 'application/json; charset=utf-8',
          [fetchedAtHeader]: String(Date.now()),
        },
      }));
      return data;
    })();
    try { return await syncing; } finally { syncing = null; }
  }

  window.FarmaOffline = { load, sync };

  const city = document.body.dataset.offlineCity;
  if (city) {
    try { localStorage.setItem('fg_offline_city', city); }
    catch (error) { console.warn('No se pudo recordar la ciudad para el modo sin conexión.', error); }
  }

  const status = document.querySelector('[data-connection-status]');
  if (!status) return;
  let retry = false;
  function show(message) {
    status.textContent = message;
    status.hidden = !message;
  }
  let clearStatusTimer;
  function update(force, announceRecovery) {
    if (!navigator.onLine) {
      show('Sin conexión. Puedes consultar la última copia guardada; confirma el stock con la farmacia.');
      return;
    }
    if (announceRecovery) {
      clearTimeout(clearStatusTimer);
      show('Conexión recuperada. Sincronizando para obtener la última versión…');
    }
    sync(force || retry).then(() => {
      retry = false;
      if (announceRecovery) {
        show('Catálogo actualizado.');
        clearStatusTimer = setTimeout(() => show(''), 4000);
      } else show('');
    }).catch((error) => {
      retry = true;
      console.warn('No se pudo actualizar la copia pública sin conexión.', error);
      show('No se pudo actualizar la copia sin conexión. Comprueba tu conexión o el almacenamiento del navegador.');
    });
  }
  window.addEventListener('offline', () => update(false));
  window.addEventListener('online', () => update(true, true));
  window.setInterval(() => update(false), 60000);
  update(false);
})();
