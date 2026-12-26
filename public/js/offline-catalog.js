(function () {
  'use strict';
  const cacheName = 'fg-public-catalog-v2';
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
    const data = await response.clone().json();
    if (!valid(data)) throw new Error('La copia sin conexión está dañada. Conéctate para actualizarla.');
    const headerTime = Number(response.headers && response.headers.get(fetchedAtHeader));
    return { data, fetchedAt: Number.isFinite(headerTime) && headerTime > 0 ? headerTime : Date.parse(data.updatedAt) };
  }
  function isFresh(saved) {
    if (!saved || !Number.isFinite(saved.fetchedAt)) return false;
    const age = Date.now() - saved.fetchedAt;
    return age >= 0 && age < maxAge;
  }
  async function load() {
    const saved = await readSaved();
    if (!saved) return null;
    if (!isFresh(saved)) throw new Error('La copia guardada tiene más de 3 días. Conéctate para actualizarla.');
    return saved.data;
  }
  async function loadWithMeta() {
    const saved = await readSaved();
    if (!saved) return null;
    return { data: saved.data, fetchedAt: saved.fetchedAt, fresh: isFresh(saved) };
  }
  async function sync(force) {
    if (syncing) return syncing;
    syncing = (async () => {
      if (!window.caches) throw new Error('El navegador no permite guardar la copia sin conexión.');
      if (!force) {
        let saved;
        try { saved = await readSaved(); } catch (error) { console.warn('No se pudo leer la copia anterior.', error); }
        if (isFresh(saved)) return saved.data;
      }
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      let response, body, data;
      try {
        response = await fetch(catalogUrl, { credentials: 'omit', cache: 'no-store', signal: controller.signal });
        if (!response.ok) throw new Error('El servidor no pudo actualizar la copia sin conexión.');
        body = await response.text();
        data = JSON.parse(body);
      } finally { clearTimeout(timeout); }
      if (!valid(data)) throw new Error('El servidor devolvió una copia sin conexión no válida.');
      const headers = new Headers({ 'Content-Type': response.headers.get('Content-Type') || 'application/json; charset=utf-8' });
      headers.set(fetchedAtHeader, String(Date.now()));
      await (await caches.open(cacheName)).put(catalogUrl, new Response(body, { status: 200, headers }));
      return data;
    })();
    try { return await syncing; } finally { syncing = null; }
  }
  window.FarmaOffline = { load, loadWithMeta, sync };
  const city = document.body.dataset.offlineCity;
  if (city) { try { localStorage.setItem('fg_offline_city', city); } catch (error) { console.warn(error); } }
  const status = document.querySelector('[data-connection-status]');
  if (!status) return;
  let retry = false, clearStatusTimer;
  const show = (message) => { status.textContent = message; status.hidden = !message; };
  async function offlineMessage() {
    try {
      const saved = await loadWithMeta();
      if (!saved) { show('Sin conexión. Conéctate una vez para preparar las consultas en este dispositivo.'); return; }
      const date = new Date(saved.fetchedAt).toLocaleString('es-GQ', { dateStyle: 'medium', timeStyle: 'short' });
      show('Sin conexión · Copia guardada el ' + date + (saved.fresh ? '. Precios y disponibilidad pueden haber cambiado; confirma con la farmacia.' : ' · tiene más de 3 días y ya no se considera vigente.'));
    } catch (error) {
      show('Sin conexión. No hay una copia vigente en este dispositivo.');
    }
  }
  function update(force, recovered) {
    if (!navigator.onLine) { offlineMessage(); return; }
    if (recovered) { clearTimeout(clearStatusTimer); show('Conexión recuperada. Sincronizando para obtener la última versión…'); }
    sync(force || retry).then((data) => {
      retry = false;
      window.dispatchEvent(new CustomEvent('fg-offline-catalog-updated', { detail: data }));
      if (recovered) { show('Catálogo actualizado.'); clearStatusTimer = setTimeout(() => show(''), 4000); }
      else show('');
    }).catch((error) => { retry = true; console.warn('No se pudo actualizar el catálogo offline.', error); show('No se pudo actualizar la copia sin conexión. Se reintentará cuando vuelva la conexión.'); });
  }
  window.addEventListener('offline', () => update(false));
  window.addEventListener('online', () => update(true, true));
  window.setInterval(() => update(false), 60000);
  // Refresca al abrir la home; la copia de tres días es para continuidad offline,
  // no para dejar de consultar el servidor mientras sí hay conexión.
  update(true);
})();
