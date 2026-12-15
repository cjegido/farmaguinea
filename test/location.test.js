'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { resolveLocation } = require('../src/location');

const cities = [
  { name: 'Malabo' },
  { name: 'Ebebiyín' },
];

test('manual city takes precedence over Cloudflare location', () => {
  assert.deepEqual(
    resolveLocation({ selectedCity: 'Bata', country: 'GQ', city: 'Malabo' }, [...cities, { name: 'Bata' }]),
    { city: 'Bata', source: 'manual' }
  );
});

test('matches an encoded Cloudflare city without accent sensitivity', () => {
  assert.deepEqual(
    resolveLocation({ country: 'GQ', city: 'Ebebiy%C3%ADn' }, cities),
    { city: 'Ebebiyín', source: 'ip' }
  );
});

test('ignores unsupported cities and non-Guinea locations', () => {
  assert.equal(resolveLocation({ country: 'GQ', city: 'Libreville' }, cities), null);
  assert.equal(resolveLocation({ country: 'GA', city: 'Malabo' }, cities), null);
});
