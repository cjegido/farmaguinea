'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const serviceWorker = fs.readFileSync(path.join(__dirname, '..', 'public', 'sw.js'), 'utf8');

function createWorker(fetchImpl, matchImpl, addImpl = async () => {}) {
  const listeners = {};
  const cacheLookups = [];
  let cacheWrites = 0;
  const caches = {
    open: async () => ({
      add: addImpl,
      put: async () => { cacheWrites += 1; },
    }),
    match: async (key) => {
      cacheLookups.push(key);
      return matchImpl(key);
    },
  };
  vm.runInNewContext(serviceWorker, {
    caches,
    fetch: fetchImpl,
    location: { origin: 'https://farmaguinea.com' },
    Promise,
    Request: class Request {},
    self: { addEventListener: (name, listener) => { listeners[name] = listener; } },
    URL,
  });
  return { listeners, cacheLookups, get cacheWrites() { return cacheWrites; } };
}

function requestNavigation(worker, url) {
  let response;
  worker.listeners.fetch({
    request: { method: 'GET', mode: 'navigate', url },
    respondWith: (promise) => { response = promise; },
  });
  return response;
}

test('navigation responses are not cached by URL across city sessions', async () => {
  const networkResponse = new Response('fresh city page');
  const worker = createWorker(async () => networkResponse, async () => null);
  const response = await requestNavigation(worker, 'https://farmaguinea.com/');

  assert.equal(await response.text(), 'fresh city page');
  assert.equal(worker.cacheWrites, 0);
  assert.deepEqual(worker.cacheLookups, []);
});

test('failed navigations fall back only to the generic offline page', async () => {
  const offlineResponse = new Response('offline');
  const worker = createWorker(async () => { throw new Error('network unavailable'); },
    async (key) => key === '/offline.html' ? offlineResponse : null);
  const response = await requestNavigation(worker, 'https://farmaguinea.com/');

  assert.equal(await response.text(), 'offline');
  assert.deepEqual(worker.cacheLookups, ['/offline.html']);
});

test('offline stock navigation uses a static shell, not a cached pharmacy session', async () => {
  const offlineResponse = new Response('inventory offline');
  const worker = createWorker(async () => { throw new Error('network unavailable'); },
    async (key) => key === '/inventory-offline.html' ? offlineResponse : null);
  const response = await requestNavigation(worker, 'https://farmaguinea.com/panel/stock');
  assert.equal(await response.text(), 'inventory offline');
  assert.deepEqual(worker.cacheLookups, ['/inventory-offline.html']);
  assert.equal(worker.cacheWrites, 0);
});

test('service worker installation fails if required offline assets cannot be cached', async () => {
  const worker = createWorker(async () => null, async () => null, async () => { throw new Error('cache failure'); });
  let installation;
  worker.listeners.install({ waitUntil: (promise) => { installation = promise; } });
  await assert.rejects(installation, /cache failure/);
});
