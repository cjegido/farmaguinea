'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { cityFromCookie, resolveLocation } = require('../src/location');

const cities = [
  { name: 'Malabo', lat: 3.75, lon: 8.78 },
  { name: 'Ebebiyín', lat: 2.15, lon: 11.32 },
];

test('manual city takes precedence over Cloudflare location', () => {
  assert.deepEqual(
    resolveLocation({ selectedCity: 'Bata', country: 'GQ', city: 'Malabo' }, [...cities, { name: 'Bata', lat: 1.87, lon: 9.77 }]),
    { city: 'Bata', source: 'manual', latitude: 1.87, longitude: 9.77 }
  );
});

test('matches an encoded Cloudflare city without accent sensitivity', () => {
  assert.deepEqual(
    resolveLocation({ country: 'GQ', city: 'Ebebiy%C3%ADn' }, cities),
    { city: 'Ebebiyín', source: 'ip', latitude: 2.15, longitude: 11.32 }
  );
});

test('ignores unsupported cities and non-Guinea locations', () => {
  assert.equal(resolveLocation({ country: 'GQ', city: 'Libreville' }, cities), null);
  assert.equal(resolveLocation({ country: 'GA', city: 'Malabo' }, cities), null);
});

test('reads an encoded saved city without confusing other cookies or invalid encoding', () => {
  assert.equal(cityFromCookie('fg_city_old=Bata; fg_city=Ebebiy%C3%ADn; other=x'), 'Ebebiyín');
  assert.equal(cityFromCookie('fg_city=%E0%A4%A'), null);
  assert.equal(cityFromCookie('fg_city_old=Bata'), null);
});
