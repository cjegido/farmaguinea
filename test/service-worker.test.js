'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const serviceWorker = fs.readFileSync(path.join(__dirname, '..', 'public', 'sw.js'), 'utf8');

function createWorker(fetchImpl, matchImpl) {
  const listeners = {};
  const cacheLookups = [];
  let cacheWrites = 0;
  const caches = {
    open: async () => ({
      add: async () => {},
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
    location: { origin: 'https://nodo.bayamselam.net' },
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
  const response = await requestNavigation(worker, 'https://nodo.bayamselam.net/');

  assert.equal(await response.text(), 'fresh city page');
  assert.equal(worker.cacheWrites, 0);
  assert.deepEqual(worker.cacheLookups, []);
});

test('failed navigations fall back only to the generic offline page', async () => {
  const offlineResponse = new Response('offline');
  const worker = createWorker(async () => { throw new Error('network unavailable'); },
    async (key) => key === '/offline.html' ? offlineResponse : null);
  const response = await requestNavigation(worker, 'https://nodo.bayamselam.net/');

  assert.equal(await response.text(), 'offline');
  assert.deepEqual(worker.cacheLookups, ['/offline.html']);
});
