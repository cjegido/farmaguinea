'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');
const { TextEncoder, TextDecoder } = require('node:util');

const serviceWorker = fs.readFileSync(path.join(__dirname, '..', 'public', 'sw.js'), 'utf8');

function createWorker(fetchImpl, matchImpl, addImpl = async () => {}) {
  const listeners = {};
  const cacheLookups = [];
  let cacheWrites = 0;
  let lastMatchOptions;
  const caches = {
    open: async () => ({
      add: addImpl,
      put: async () => { cacheWrites += 1; },
    }),
    match: async (key, options) => {
      cacheLookups.push(key);
      lastMatchOptions = options;
      return matchImpl(key);
    },
  };
  vm.runInNewContext(serviceWorker, {
    caches,
    fetch: fetchImpl,
    location: { origin: 'https://farmaguinea.com' },
    Promise, AbortController, Headers, Response, setTimeout, clearTimeout,
    Request: class Request { constructor(url, options) { this.url = url; this.options = options || {}; } },
    self: { addEventListener: (name, listener) => { listeners[name] = listener; }, skipWaiting: async () => {} },
    URL,
  });
  return { listeners, cacheLookups, get cacheWrites() { return cacheWrites; }, get lastMatchOptions() { return lastMatchOptions; } };
}

function requestNavigation(worker, url) {
  let response;
  worker.listeners.fetch({
    request: { method: 'GET', mode: 'navigate', url },
    respondWith: (promise) => { response = promise; },
  });
  return response;
}

test('public navigation does not persist searched URLs in the page cache', async () => {
  const networkResponse = new Response('fresh city page', { headers: { 'Content-Type': 'text/html' } });
  const worker = createWorker(async () => networkResponse, async () => null);
  const response = await requestNavigation(worker, 'https://farmaguinea.com/medicamentos?q=paracetamol');

  assert.equal(await response.text(), 'fresh city page');
  assert.equal(worker.cacheWrites, 0);
  assert.deepEqual(worker.cacheLookups, []);
});

test('failed public navigations reuse the cached homepage shell, not offline.html', async () => {
  const offlineResponse = new Response('<main>homepage shell</main>', { headers: { 'Content-Type': 'text/html' } });
  const worker = createWorker(async () => { throw new Error('network unavailable'); },
    async (key) => key === '/' ? offlineResponse : null);
  const response = await requestNavigation(worker, 'https://farmaguinea.com/medicamentos?q=paracetamol');

  assert.match(await response.text(), /homepage shell/);
  assert.deepEqual(worker.cacheLookups, ['/']);
});

test('cached static resources ignore Vary and version query mismatches', async () => {
  const worker = createWorker(async () => { throw new Error('network unavailable'); },
    async (key) => (key.url || key) === 'https://farmaguinea.com/js/catalog-search.js?v=2' ? new Response('cached search') : null);
  let response;
  worker.listeners.fetch({
    request: { method: 'GET', mode: 'cors', url: 'https://farmaguinea.com/js/catalog-search.js?v=2' },
    respondWith: (promise) => { response = promise; },
  });
  assert.equal(await (await response).text(), 'cached search');
  assert.equal(JSON.stringify(worker.lastMatchOptions), JSON.stringify({ ignoreSearch: true, ignoreVary: true }));
});

test('offline stock navigation uses a static shell, not a cached pharmacy session', async () => {
  const offlineResponse = new Response('inventory offline');
  const worker = createWorker(async () => { throw new Error('network unavailable'); },
    async (key) => key === '/inventory-offline.html' ? offlineResponse : null);
  const response = await requestNavigation(worker, 'https://farmaguinea.com/panel/stock');
  assert.equal(await response.text(), 'inventory offline');
  assert.deepEqual(worker.cacheLookups, ['/inventory-offline.html']);
  assert.equal(worker.cacheWrites, 0);
  const shell = fs.readFileSync(path.join(__dirname, '..', 'public', 'inventory-offline.html'), 'utf8');
  assert.match(shell, /Conéctate e inicia sesión/);
  assert.doesNotMatch(shell, /data-inventory-app|\/js\/inventory\.js/);
});

test('opening inventory without an authenticated connection never reads local stock', async () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'inventory.js'), 'utf8');
  for (const offline of [false, true]) {
    let databaseOpened = false;
    const root = { innerHTML: '', textContent: '' };
    const indexedDB = { open() { databaseOpened = true; throw new Error('Unexpected database access'); } };
    vm.runInNewContext(code, {
      document: { querySelector: () => root },
      window: { isSecureContext: true, indexedDB },
      crypto: webcrypto, indexedDB, TextEncoder, TextDecoder, Uint8Array,
      fetch: async (url) => {
        if (url.startsWith('/inventory-widget')) return { ok: true, text: async () => '' };
        if (offline) throw new Error('network unavailable');
        return { ok: false, status: 401, json: async () => ({ error: 'Inicia sesión para gestionar el inventario.' }) };
      },
    });
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(databaseOpened, false);
    assert.match(root.textContent, offline ? /Necesitas conexión/ : /Inicia sesión/);
  }
});

test('API requests never fall back to cached private or outdated responses', async () => {
  const worker = createWorker(async () => { throw new Error('network unavailable'); },
    async () => new Response('cached private data'));
  for (const pathname of ['/api/panel/inventory', '/api/offline-catalog']) {
    let response;
    worker.listeners.fetch({
      request: { method: 'GET', mode: 'cors', url: `https://farmaguinea.com${pathname}` },
      respondWith: (promise) => { response = promise; },
    });
    await assert.rejects(response, /network unavailable/);
  }
  assert.deepEqual(worker.cacheLookups, []);
});

test('service worker updates preserve the public snapshot and unrelated caches', async () => {
  const listeners = {};
  const deleted = [];
  const caches = {
    keys: async () => ['fg-cache-v11', 'fg-cache-v12', 'fg-public-catalog-v1', 'fg-public-pages-v1', 'another-app-cache'],
    delete: async (key) => { deleted.push(key); },
  };
  vm.runInNewContext(serviceWorker, {
    caches, Promise, URL,
    self: { addEventListener: (name, listener) => { listeners[name] = listener; }, clients: { claim: async () => {} } },
  });
  let activation;
  listeners.activate({ waitUntil: (promise) => { activation = promise; } });
  await activation;
  assert.deepEqual(deleted, ['fg-cache-v11', 'fg-cache-v12', 'fg-public-catalog-v1', 'fg-public-pages-v1']);
});

test('public snapshot updates only after a valid response and preserves the last copy on failure', async () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'offline-catalog.js'), 'utf8');
  const snapshot = {
    updatedAt: new Date().toISOString(), pharmacies: [{ name: 'Farmacia Uno' }],
    medications: [], cities: [], symptoms: [], availability: [],
  };
  let saved;
  let answer = new Response(JSON.stringify(snapshot), { status: 200 });
  let requests = 0;
  const caches = { open: async () => ({
    match: async () => saved && saved.clone(),
    put: async (key, response) => { saved = response.clone(); },
  }) };
  const window = { caches };
  vm.runInNewContext(code, {
    window, caches, Date, Number, Array, console, AbortController, Headers, Response, setTimeout, clearTimeout,
    document: { body: { dataset: {} }, querySelector: () => null },
    fetch: async (url, options) => {
      requests += 1;
      assert.equal(url, '/api/offline-catalog');
      assert.equal(options.credentials, 'omit');
      return answer.clone();
    },
  });
  await window.FarmaOffline.sync(false);
  assert.equal((await window.FarmaOffline.load()).pharmacies[0].name, 'Farmacia Uno');
  await window.FarmaOffline.sync(false);
  assert.equal(requests, 1);
  answer = new Response(JSON.stringify({ error: 'unavailable' }), { status: 503 });
  await assert.rejects(window.FarmaOffline.sync(true), /no pudo actualizar/);
  answer = new Response(JSON.stringify({ updatedAt: snapshot.updatedAt }), { status: 200 });
  await assert.rejects(window.FarmaOffline.sync(true), /no válida/);
  assert.equal((await window.FarmaOffline.load()).pharmacies[0].name, 'Farmacia Uno');
});

test('service worker prepares a generic homepage shell without cookies', async () => {
  const requests = [];
  const worker = createWorker(async (request) => {
    requests.push(request);
    return new Response('<html>public shell</html>', { headers: { 'Content-Type': 'text/html' } });
  }, async () => null);
  let installation;
  worker.listeners.install({ waitUntil: (promise) => { installation = promise; } });
  await installation;
  assert.ok(requests.some((request) => request.url === '/' && request.options.credentials === 'omit'));
  assert.ok(worker.cacheWrites > 0);
  assert.match(serviceWorker, /fg-public-catalog-v2/);
});
