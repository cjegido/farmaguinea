'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const ejs = require('ejs');
const { pharmacies: demoPharmacies, importDemoPharmacies } = require('../src/demo-pharmacies');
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
    { id: 'p1', name: 'Farmacia Centro', street: 'Centro', estado: 'demo' },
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
  assert.match(html, /class="demo-badge">Prueba<\/span> Farmacia Centro/);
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

function demoConnection(initialPharmacies = []) {
  let state = { pharmacies: initialPharmacies.slice(), stock: [], services: [] };
  let snapshot;
  return {
    get state() { return state; },
    async beginTransaction() { snapshot = structuredClone(state); },
    async commit() { snapshot = null; },
    async rollback() { state = snapshot; },
    async query(sql, params) {
      if (sql.includes('FROM medications WHERE')) return [params[0].map((id) => ({ id }))];
      if (sql.includes('FROM services_catalog WHERE')) return [params[0].map((id) => ({ id }))];
      if (sql.startsWith('SELECT id, name, city, estado')) {
        return [state.pharmacies.filter((p) => p.id === params[0] || (p.name === params[1] && p.city === params[2]))];
      }
      if (sql.startsWith('INSERT INTO pharmacies')) {
        state.pharmacies.push({ id: params[0], name: params[1], address: params[2], city: params[3], estado: 'demo' });
        return [{}];
      }
      if (sql.startsWith('SELECT medicine_id')) return [state.stock.filter((s) => s.farmacia_id === params[0])];
      if (sql.startsWith('INSERT INTO pharmacy_stock')) {
        state.stock.push({ id: params[0], farmacia_id: params[1], medicine_id: params[2], disponible: params[3] });
        return [{}];
      }
      if (sql.startsWith('SELECT servicio_id')) return [state.services.filter((s) => s.farmacia_id === params[0])];
      if (sql.startsWith('INSERT INTO pharmacy_services')) {
        state.services.push({ id: params[0], farmacia_id: params[1], servicio_id: params[2] });
        return [{}];
      }
      throw new Error(`Consulta inesperada: ${sql}`);
    },
  };
}

test('demo import adds five pharmacies per city with simulated data and is repeatable', async () => {
  const conn = demoConnection();
  assert.deepEqual(await importDemoPharmacies(conn), { created: 10, total: 10 });
  assert.equal(conn.state.pharmacies.filter((p) => p.city === 'Malabo').length, 5);
  assert.equal(conn.state.pharmacies.filter((p) => p.city === 'Bata').length, 5);
  assert.equal(conn.state.stock.length, 60);
  assert.equal(conn.state.services.length, 30);
  assert.deepEqual(await importDemoPharmacies(conn), { created: 0, total: 10 });
  assert.equal(conn.state.stock.length, 60);
  assert.equal(conn.state.services.length, 30);
});

test('demo import rolls back rather than altering a pre-existing pharmacy', async () => {
  const existing = { id: 'real', name: demoPharmacies[2].name, city: 'Malabo', estado: 'activa' };
  const conn = demoConnection([existing]);
  await assert.rejects(importDemoPharmacies(conn), /Ya existe una farmacia diferente/);
  assert.deepEqual(conn.state, { pharmacies: [existing], stock: [], services: [] });
});

test('demo import stops before writing if the required catalog is incomplete', async () => {
  const conn = demoConnection();
  const query = conn.query;
  conn.query = async (sql, params) => sql.includes('FROM medications WHERE') ? [[]] : query(sql, params);
  await assert.rejects(importDemoPharmacies(conn), /Faltan medicamentos o servicios activos/);
  assert.deepEqual(conn.state, { pharmacies: [], stock: [], services: [] });
});
