'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const ejs = require('ejs');
const {
  resolveDirectoryCity,
  sortByProximity,
  filterByNeighborhood,
} = require('../src/pharmacy-directory');

const cities = [{ name: 'Malabo' }, { name: 'Bata' }];

test('directory city follows the user location before an old city query', () => {
  assert.equal(
    resolveDirectoryCity({ city: 'Malabo' }, 'Bata', cities),
    'Malabo'
  );
});

test('directory accepts a known city query only when location is unavailable', () => {
  assert.equal(resolveDirectoryCity(null, 'bata', cities), 'Bata');
  assert.equal(resolveDirectoryCity(null, 'Libreville', cities), '');
});

test('sorts pharmacies by distance and leaves pharmacies without coordinates last', () => {
  const pharmacies = [
    { name: 'Lejos', latitude: 2, longitude: 8 },
    { name: 'Sin coordenadas' },
    { name: 'Cerca', latitude: 3.75, longitude: 8.78 },
  ];

  const sorted = sortByProximity(pharmacies, { latitude: 3.75, longitude: 8.78 });

  assert.deepEqual(sorted.map((pharmacy) => pharmacy.name), ['Cerca', 'Lejos', 'Sin coordenadas']);
  assert.equal(sorted[0].distance_km, 0);
  assert.equal(sorted[2].distance_km, null);
});

test('neighborhood filter is accent-insensitive and only exposes local neighborhoods', () => {
  const pharmacies = [
    { name: 'Farmacia Centro', street: 'Centro' },
    { name: 'Farmacia Amilivia', street: 'Amilivia' },
    { name: 'Farmacia Amilivia Dos', street: 'amilivia' },
    { name: 'Farmacia sin barrio', street: '' },
  ];

  const filtered = filterByNeighborhood(pharmacies, 'amilívia');
  assert.deepEqual(filtered.neighborhoods, ['Amilivia', 'Centro']);
  assert.equal(filtered.selectedNeighborhood, 'Amilivia');
  assert.deepEqual(filtered.pharmacies, [pharmacies[1], pharmacies[2]]);
});

test('pharmacy directory renders a compact city list and barrio filter', async () => {
  const pharmacies = [
    { id: 'p1', name: 'Farmacia Centro', street: 'Centro' },
    { id: 'p2', name: 'Farmacia Amilivia', street: 'Amilivia' },
  ];
  const html = await ejs.renderFile(path.join(__dirname, '..', 'views', 'farmacias.ejs'), {
    title: 'Farmacias en Malabo',
    active: 'farmacias',
    cssV: '1',
    jsV: '1',
    currentUser: null,
    city: 'Malabo',
    location: { city: 'Malabo', source: 'manual' },
    cities: [{ name: 'Malabo', lat: 3.75, lon: 8.78 }, { name: 'Bata', lat: 1.87, lon: 9.77 }],
    nextPath: '/farmacias',
    pharmacies,
    neighborhoods: ['Amilivia', 'Centro'],
    selectedNeighborhood: '',
    guardia: false,
  });

  assert.match(html, /Farmacias en Malabo/);
  assert.match(html, /name="barrio"/);
  assert.match(html, /Farmacia Centro/);
  assert.match(html, /Farmacia Amilivia/);
  assert.doesNotMatch(html, /Todas las ciudades|Verificadas|De guardia/);
  assert.doesNotMatch(html, /ph-row-ava|estado-open|v-check/);
});

test('pharmacy directory asks for a city instead of listing every city', async () => {
  const html = await ejs.renderFile(path.join(__dirname, '..', 'views', 'farmacias.ejs'), {
    title: 'Farmacias',
    active: 'farmacias',
    cssV: '1',
    jsV: '1',
    currentUser: null,
    city: '',
    location: null,
    cities: [{ name: 'Malabo', lat: 3.75, lon: 8.78 }, { name: 'Bata', lat: 1.87, lon: 9.77 }],
    nextPath: '/farmacias',
    pharmacies: [],
    neighborhoods: [],
    selectedNeighborhood: '',
    guardia: false,
  });

  assert.match(html, /Elige tu ciudad o usa tu ubicación/);
  assert.match(html, /data-use-location/);
  assert.doesNotMatch(html, /Todas las ciudades|pharmacy-directory-list/);
});
