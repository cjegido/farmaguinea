(function () {
  'use strict';
  const cacheName = 'fg-public-catalog-v1';
  const catalogUrl = '/api/offline-catalog';
  const maxAge = 15 * 60 * 1000;
  let syncing;

  function valid(data) {
    return data && Number.isFinite(Date.parse(data.updatedAt)) &&
      Array.isArray(data.medications) && Array.isArray(data.pharmacies) &&
      Array.isArray(data.cities) && Array.isArray(data.symptoms) && Array.isArray(data.availability);
  }

  async function load() {
    if (!window.caches) throw new Error('El navegador no permite guardar la copia sin conexión.');
    const cache = await caches.open(cacheName);
    const response = await cache.match(catalogUrl);
    if (!response) return null;
    const data = await response.json();
    if (!valid(data)) throw new Error('La copia sin conexión está dañada. Conéctate para actualizarla.');
    return data;
  }

  async function sync(force) {
    if (syncing) return syncing;
    syncing = (async () => {
      if (!window.caches) throw new Error('El navegador no permite guardar la copia sin conexión.');
      if (!force) {
        let saved;
        try { saved = await load(); }
        catch (error) { console.warn('No se pudo leer la copia anterior; se intentará actualizar.', error); }
        const age = saved && Date.now() - Date.parse(saved.updatedAt);
        if (saved && age >= 0 && age < maxAge) return saved;
      }
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      let response, data;
      try {
        response = await fetch(catalogUrl, { credentials: 'omit', cache: 'no-store', signal: controller.signal });
        if (!response.ok) throw new Error('El servidor no pudo actualizar la copia sin conexión.');
        data = await response.clone().json();
      } finally { clearTimeout(timeout); }
      if (!valid(data)) throw new Error('El servidor devolvió una copia sin conexión no válida.');
      const cache = await caches.open(cacheName);
      await cache.put(catalogUrl, response);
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
  function update(force) {
    if (!navigator.onLine) {
      show('Sin conexión. Puedes consultar la última copia guardada; confirma el stock con la farmacia.');
      return;
    }
    sync(force || retry).then(() => { retry = false; show(''); }).catch((error) => {
      retry = true;
      console.warn('No se pudo actualizar la copia pública sin conexión.', error);
      show('No se pudo actualizar la copia sin conexión. Comprueba tu conexión o el almacenamiento del navegador.');
    });
  }
  window.addEventListener('offline', () => update(false));
  window.addEventListener('online', () => update(true));
  window.setInterval(() => update(false), 60000);
  update(false);
})();
