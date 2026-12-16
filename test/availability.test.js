'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { distanceKm, sortAvailability } = require('../src/availability');

test('availability ordering prefers available pharmacies, then proximity and price', () => {
  const rows = [
    { name: 'Unavailable nearby', is_available: 0, is_demo: 0, precio_xaf: 100, latitude: 3.75, longitude: 8.78 },
    { name: 'Farther', is_available: 1, is_demo: 0, precio_xaf: 500, latitude: 1.87, longitude: 9.77 },
    { name: 'Near but dearer', is_available: 1, is_demo: 0, precio_xaf: 900, latitude: 3.75, longitude: 8.78 },
    { name: 'Near and cheaper', is_available: 1, is_demo: 0, precio_xaf: 700, latitude: 3.75, longitude: 8.78 },
  ];

  assert.deepEqual(
    sortAvailability(rows, { latitude: 3.75, longitude: 8.78 }).map((row) => row.name),
    ['Near and cheaper', 'Near but dearer', 'Farther', 'Unavailable nearby']
  );
});

test('distance is unavailable when either location lacks coordinates', () => {
  assert.equal(distanceKm({ latitude: 3.75, longitude: 8.78 }, { latitude: null, longitude: null }), null);
});

test('without a resolved location, available real listings are sorted by price', () => {
  const rows = [
    { name: 'Demo', is_available: 1, is_demo: 1, precio_xaf: 300 },
    { name: 'Real expensive', is_available: 1, is_demo: 0, precio_xaf: 500 },
    { name: 'Real cheaper', is_available: 1, is_demo: 0, precio_xaf: 200 },
  ];

  assert.deepEqual(sortAvailability(rows, null).map((row) => row.name), ['Real cheaper', 'Real expensive', 'Demo']);
});
