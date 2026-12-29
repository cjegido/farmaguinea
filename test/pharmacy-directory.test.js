'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const ejs = require('ejs');
const { pharmacies: requestedPharmacies, oldIds, importDemoPharmacies } = require('../src/demo-pharmacies');
const { applyDemoSchedules } = require('../src/demo-schedules');
const { DAYS, pharmacyStatus, scheduleFromForm } = require('../src/openingHours');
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
  assert.ok(html.indexOf('data-location-picker') < html.indexOf('</header>'));
  assert.equal((html.match(/data-location-picker/g) || []).length, 1);
  assert.doesNotMatch(html, /Ordenadas por distancia aproximada|Directorio<\/p>/);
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

  assert.match(html, /Pulsa «Elegir ciudad» arriba/);
  assert.match(html, /data-use-location/);
  assert.doesNotMatch(html, /Todas las ciudades|pharmacy-directory-list/);
});

function demoConnection(initial = {}) {
  let state = { pharmacies: [], stock: [], services: [], users: [], followers: [], markers: [], ...initial };
  let snapshot;
  return {
    get state() { return state; },
    async beginTransaction() { snapshot = structuredClone(state); },
    async commit() { snapshot = null; },
    async rollback() { state = snapshot; },
    async query(sql, params) {
      if (sql.startsWith('SELECT name FROM schema_migrations')) return [state.markers.filter((name) => name === params[0]).map((name) => ({ name }))];
      if (sql.startsWith('INSERT INTO schema_migrations')) { state.markers.push(params[0]); return [{}]; }
      if (sql.includes('FROM medications WHERE')) return [params[0].map((id) => ({ id }))];
      if (sql.startsWith('SELECT id, estado FROM pharmacies')) return [state.pharmacies.filter((p) => params[0].includes(p.id))];
      if (sql.startsWith('SELECT id FROM pharmacy_users')) {
        const ids = Array.isArray(params[0]) ? params[0] : [params[0]];
        return [state.users.filter((u) => ids.includes(u.pharmacy_id))];
      }
      if (sql.startsWith('SELECT id FROM pharmacy_push_subscriptions')) return [state.followers.filter((u) => params[0].includes(u.pharmacy_id))];
      if (sql.startsWith('SELECT id FROM pharmacy_stock')) return [state.stock.filter((s) => params[0].includes(s.farmacia_id) && s.is_demo !== 1)];
      if (sql.startsWith('SELECT id FROM pharmacy_services')) return [state.services.filter((s) => params[0].includes(s.farmacia_id) && !s.id.startsWith('demo_sv_'))];
      if (sql.startsWith('DELETE FROM pharmacy_stock')) {
        const ids = Array.isArray(params[0]) ? params[0] : [params[0]];
        state.stock = state.stock.filter((s) => !ids.includes(s.farmacia_id) || s.is_demo !== 1);
        return [{}];
      }
      if (sql.startsWith('DELETE FROM pharmacy_services')) {
        const ids = Array.isArray(params[0]) ? params[0] : [params[0]];
        state.services = state.services.filter((s) => !ids.includes(s.farmacia_id) ||
          (params[1] && (!params[1].includes(s.id) || s.disponible !== 'si' ||
            s.precio_xaf != null || s.horario != null || s.notas != null)));
        return [{}];
      }
      if (sql.startsWith('DELETE FROM pharmacies')) {
        state.pharmacies = state.pharmacies.filter((p) => !params[0].includes(p.id) || p.estado !== params[1]);
        return [{}];
      }
      if (sql.startsWith('SELECT id, name, city, license_number')) {
        return [state.pharmacies.filter((p) => p.id === params[0] || (p.name === params[1] && p.city === params[2]))];
      }
      if (sql.startsWith('INSERT INTO pharmacies')) {
        state.pharmacies.push({ id: params[0], name: params[1], street: params[2], city: params[3], reference_point: params[4], estado: 'listada' });
        return [{}];
      }
      if (sql.startsWith('UPDATE pharmacies SET address = NULL')) {
        const p = state.pharmacies.find((row) => row.id === params[2]);
        Object.assign(p, { address: null, street: params[0], reference_point: params[1], latitude: null, longitude: null });
        return [{}];
      }
      if (sql.startsWith('UPDATE pharmacies')) {
        const p = state.pharmacies.find((row) => row.id === params[3]);
        Object.assign(p, {
          license_number: null, description: null,
          estado: params[1] ? p.estado : 'listada',
          verified: params[2] ? p.verified : 0,
          phone: p.phone === '+240 555 808 970' ? null : p.phone,
          weekly_schedule: params[0] ? null : p.weekly_schedule,
        });
        return [{}];
      }
      if (sql.startsWith('SELECT id, is_demo FROM pharmacy_stock')) return [state.stock.filter((s) => s.farmacia_id === params[0] && s.medicine_id === params[1])];
      if (sql.startsWith('INSERT INTO pharmacy_stock')) {
        state.stock.push({ id: params[0], farmacia_id: params[1], medicine_id: params[2], precio_xaf: params[3], unidad_precio: params[4], is_demo: 1 });
        return [{}];
      }
      if (sql.startsWith('UPDATE pharmacy_stock')) {
        for (const stock of state.stock.filter((s) => s.farmacia_id === params[2] && s.medicine_id === params[3] && s.is_demo === 1)) {
          stock.precio_xaf = params[0]; stock.unidad_precio = params[1];
        }
        return [{}];
      }
      throw new Error(`Consulta inesperada: ${sql}`);
    },
  };
}

test('replaces only previous demo pharmacies, reuses existing records and records simulated prices per strip', async () => {
  const seedSchedule = Object.fromEntries(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].map((day) => [day, [{ open: day === 'sun' ? '09:00' : '08:00', close: day === 'sun' ? '13:00' : '20:00' }]]));
  const amanda = { id: 'existing', name: 'Farmacia Amanda', city: 'Malabo', license_number: 'SIM-001', description: 'Farmacia de demostración de FarmaGuinea.', phone: '+240 555 808 970', weekly_schedule: JSON.stringify(seedSchedule), verified: 1 };
  const unrelated = { id: 'real', name: 'Otra farmacia', city: 'Bata' };
  const conn = demoConnection({
    pharmacies: [...oldIds.map((id) => ({ id, estado: 'demo' })), amanda, unrelated],
    stock: [{ id: 'old-stock', farmacia_id: oldIds[0], is_demo: 1 }, { id: 'old-seed', farmacia_id: 'existing', is_demo: 1 }],
    services: [{ id: 'demo_sv_1', farmacia_id: oldIds[0] }, { id: '6b0449fa7daa95a6dfd206e2', farmacia_id: 'existing', disponible: 'si' }],
  });
  assert.deepEqual(await importDemoPharmacies(conn), { alreadyApplied: false, removed: 10, created: 7, total: 8 });
  assert.equal(conn.state.pharmacies.length, 9);
  assert.equal(conn.state.pharmacies.filter((p) => p.city === 'Malabo').length, 4);
  assert.equal(conn.state.pharmacies.filter((p) => p.city === 'Bata').length, 5);
  assert.equal(conn.state.pharmacies.find((p) => p.id === 'existing').street, 'Calle Nigeria');
  assert.equal(conn.state.pharmacies.find((p) => p.id === 'existing').phone, null);
  assert.equal(conn.state.pharmacies.find((p) => p.id === 'existing').weekly_schedule, null);
  assert.equal(conn.state.stock.length, 16);
  assert.equal(conn.state.services.length, 0);
  for (const p of conn.state.pharmacies.filter((p) => p.id !== 'real')) {
    assert.deepEqual(conn.state.stock.filter((s) => s.farmacia_id === p.id).map((s) => [s.precio_xaf, s.unidad_precio, s.is_demo]), [[50, 'tira', 1], [250, 'tira', 1]]);
  }
  const snapshot = structuredClone(conn.state);
  assert.deepEqual(await importDemoPharmacies(conn), { alreadyApplied: true });
  assert.deepEqual(conn.state, snapshot);
});

test('rolls back replacement when a previous demo pharmacy has a real account or stock', async () => {
  const conn = demoConnection({
    pharmacies: [{ id: oldIds[0], estado: 'demo' }],
    stock: [{ id: 'real-stock', farmacia_id: oldIds[0], is_demo: 0 }],
  });
  const snapshot = structuredClone(conn.state);
  await assert.rejects(importDemoPharmacies(conn), /datos o cuentas ajenos/);
  assert.deepEqual(conn.state, snapshot);
});

test('a failed account check rolls back and the replacement can be retried', async () => {
  const conn = demoConnection({ pharmacies: [{ id: oldIds[0], estado: 'demo' }] });
  const query = conn.query;
  const snapshot = structuredClone(conn.state);
  conn.query = async (sql, params) => {
    if (sql.startsWith('SELECT id FROM pharmacy_users')) throw new Error('Database error');
    return query(sql, params);
  };
  await assert.rejects(importDemoPharmacies(conn), /Database error/);
  assert.deepEqual(conn.state, snapshot);
  conn.query = query;
  assert.deepEqual(await importDemoPharmacies(conn), { alreadyApplied: false, removed: 1, created: 8, total: 8 });
});

test('preserves real pharmacy stock and fails atomically on a conflicting identifier', async () => {
  const existing = { id: 'real', name: requestedPharmacies[0].name, city: 'Malabo', estado: 'activa' };
  const realStock = { id: 'real-stock', farmacia_id: 'real', medicine_id: '6b011775584ea3242f6db362', precio_xaf: 900, is_demo: 0 };
  const conn = demoConnection({ pharmacies: [existing], stock: [realStock] });
  await importDemoPharmacies(conn);
  assert.deepEqual(conn.state.stock.find((s) => s.id === 'real-stock'), realStock);

  const conflicting = demoConnection({ pharmacies: [{ id: requestedPharmacies[1].id, name: 'Otra', city: 'Malabo' }] });
  const snapshot = structuredClone(conflicting.state);
  await assert.rejects(importDemoPharmacies(conflicting), /conflicto/);
  assert.deepEqual(conflicting.state, snapshot);
});

test('preserves contact and schedule changed on a seed pharmacy', async () => {
  const schedule = { mon: [{ open: '10:00', close: '18:00' }] };
  const conn = demoConnection({ pharmacies: [{
    id: 'existing', name: 'Farmacia Amanda', city: 'Malabo', license_number: 'SIM-001',
    description: 'Farmacia de demostración de FarmaGuinea.', phone: 'custom', weekly_schedule: schedule,
  }] });
  await importDemoPharmacies(conn);
  assert.equal(conn.state.pharmacies.find((p) => p.id === 'existing').phone, 'custom');
  assert.deepEqual(conn.state.pharmacies.find((p) => p.id === 'existing').weekly_schedule, schedule);
});

test('updates all matching locations while preserving linked accounts and real inventory', async () => {
  const realStock = { id: 'real-stock', farmacia_id: 'existing', medicine_id: '6b011775584ea3242f6db362', precio_xaf: 900, is_demo: 0 };
  const updatedService = { id: '6b0449fa7daa95a6dfd206e2', farmacia_id: 'existing', disponible: 'si', precio_xaf: 500 };
  const conn = demoConnection({
    pharmacies: [
      { id: oldIds[0], estado: 'demo' },
      { id: 'existing', name: 'Farmacia Amanda', city: 'Malabo', license_number: 'SIM-001', description: 'Farmacia de demostración de FarmaGuinea.', estado: 'activa', verified: 1, latitude: 3, longitude: 8 },
      { id: 'duplicate', name: 'Farmacia Amanda', city: 'Malabo', street: 'Centro', latitude: 3, longitude: 8 },
      { id: 'other-city', name: 'Farmacia Amanda', city: 'Bata', street: 'Otra' },
    ],
    stock: [{ id: 'demo-stock', farmacia_id: oldIds[0], is_demo: 1 }, realStock],
    services: [updatedService],
    users: [{ id: 'user', pharmacy_id: 'existing' }],
  });
  assert.deepEqual(await importDemoPharmacies(conn), { alreadyApplied: false, removed: 1, created: 7, total: 8 });
  for (const id of ['existing', 'duplicate']) {
    const pharmacy = conn.state.pharmacies.find((p) => p.id === id);
    assert.equal(pharmacy.street, 'Calle Nigeria');
    assert.equal(pharmacy.latitude, null);
    assert.equal(pharmacy.longitude, null);
    assert.equal(conn.state.stock.filter((s) => s.farmacia_id === id).length, 2);
  }
  assert.equal(conn.state.pharmacies.find((p) => p.id === 'existing').estado, 'activa');
  assert.equal(conn.state.pharmacies.find((p) => p.id === 'existing').verified, 1);
  assert.equal(conn.state.pharmacies.find((p) => p.id === 'other-city').street, 'Otra');
  assert.deepEqual(conn.state.users, [{ id: 'user', pharmacy_id: 'existing' }]);
  assert.deepEqual(conn.state.stock.find((s) => s.id === 'real-stock'), realStock);
  assert.deepEqual(conn.state.services, [updatedService]);
});

test('replacement stops before writing if the required catalog is incomplete', async () => {
  const conn = demoConnection();
  const query = conn.query;
  conn.query = async (sql, params) => sql.includes('FROM medications WHERE') ? [[]] : query(sql, params);
  const snapshot = structuredClone(conn.state);
  await assert.rejects(importDemoPharmacies(conn), /Faltan medicamentos activos/);
  assert.deepEqual(conn.state, snapshot);
});

function scheduleConnection(rows) {
  let state = { pharmacies: structuredClone(rows), markers: [] };
  let snapshot;
  return {
    get state() { return state; },
    async beginTransaction() { snapshot = structuredClone(state); },
    async commit() { snapshot = null; },
    async rollback() { state = snapshot; },
    async query(sql, params) {
      if (sql.startsWith('SELECT name FROM schema_migrations')) return [state.markers.filter((name) => name === params[0]).map((name) => ({ name }))];
      if (sql.startsWith('SELECT id, name, city FROM pharmacies')) return [state.pharmacies];
      if (sql.startsWith('UPDATE pharmacies SET demo_weekly_schedule')) {
        for (const row of state.pharmacies) {
          row.demo_weekly_schedule = JSON.parse(params[0]);
          row.demo_on_duty = Number(params[1].includes(row.id));
        }
        return [{}];
      }
      if (sql.startsWith('UPDATE pharmacies SET street')) {
        for (const row of state.pharmacies.filter((item) => params[1].includes(item.id))) {
          Object.assign(row, { street: params[0], address: null, reference_point: null, latitude: null, longitude: null });
        }
        return [{}];
      }
      if (sql.startsWith('INSERT INTO schema_migrations')) { state.markers.push(params[0]); return [{}]; }
      throw new Error(`Consulta inesperada: ${sql}`);
    },
  };
}

test('simulated schedules cover all pharmacies and exactly two guards per city', async () => {
  const rows = requestedPharmacies.map((p) => ({ ...p, weekly_schedule: { mon: [{ open: '10:00', close: '11:00' }] }, duty_shifts: [{ start: '2026-12-18' }] }));
  rows.push({ id: 'europa', city: 'Bata', name: 'Farmacia Europa', street: 'Centro' });
  rows.push({ id: 'dup', city: 'Bata', name: 'Farmacia Tania', street: 'Centro' });
  const conn = scheduleConnection(rows);
  assert.deepEqual(await applyDemoSchedules(conn), { alreadyApplied: false, pharmacies: 10, guards: 4 });
  for (const row of conn.state.pharmacies) {
    assert.deepEqual(row.demo_weekly_schedule.sun, [{ open: '08:00', close: '12:00' }, { open: '16:00', close: '20:00' }]);
    const original = rows.find((item) => item.id === row.id);
    assert.deepEqual(row.weekly_schedule, original.weekly_schedule);
    assert.deepEqual(row.duty_shifts, original.duty_shifts);
  }
  for (const city of ['Bata', 'Malabo']) {
    assert.equal(conn.state.pharmacies.filter((p) => p.city === city && p.demo_on_duty === 1).length, 2);
  }
  for (const row of conn.state.pharmacies.filter((p) => p.city === 'Bata' && ['Farmacia Europa', 'Farmacia Tania'].includes(p.name))) {
    assert.equal(row.street, 'Mbogo Sogo');
  }
  const snapshot = structuredClone(conn.state);
  assert.deepEqual(await applyDemoSchedules(conn), { alreadyApplied: true });
  assert.deepEqual(conn.state, snapshot);
});

test('simulated schedule assignment rolls back if a required pharmacy is missing', async () => {
  const conn = scheduleConnection(requestedPharmacies.filter((p) => p.name !== 'Farmacia Tania'));
  const snapshot = structuredClone(conn.state);
  await assert.rejects(applyDemoSchedules(conn), /Farmacia Tania/);
  assert.deepEqual(conn.state, snapshot);
});

test('simulated status uses both opening intervals and labels 24-hour guards', () => {
  const day = [{ open: '08:00', close: '12:00' }, { open: '16:00', close: '20:00' }];
  const pharmacy = { demo_weekly_schedule: { fri: day }, demo_on_duty: 0, is_24h: 1 };
  for (const [time, status] of [['07:30', 'open'], ['11:30', 'closed'], ['15:30', 'open'], ['19:30', 'closed']]) {
    const result = pharmacyStatus(pharmacy, new Date(`2026-12-18T${time}:00Z`));
    assert.equal(result.status, status);
    assert.match(result.label, /simulado/);
  }
  const guard = pharmacyStatus({ ...pharmacy, demo_on_duty: 1 }, new Date('2026-12-18T02:00:00Z'));
  assert.equal(guard.onDuty, true);
  assert.equal(guard.label, 'Guardia simulada · 24 h');
});

test('pharmacy schedule form preserves two daily opening periods', () => {
  const result = scheduleFromForm({ open_mon: '08:00', close_mon: '12:00', open2_mon: '16:00', close2_mon: '20:00' });
  assert.deepEqual(result.mon, [{ open: '08:00', close: '12:00' }, { open: '16:00', close: '20:00' }]);
  assert.deepEqual(result.tue, []);
});

test('profile displays both real schedule periods without automatically publishing them', async () => {
  const html = await ejs.renderFile(path.join(__dirname, '..', 'views', 'panel', 'perfil.ejs'), {
    title: 'Perfil', active: 'cuenta', cssV: '1', jsV: '1', currentUser: null,
    pharmacy: {
      name: 'Farmacia',
      demo_weekly_schedule: { mon: [{ open: '08:00', close: '12:00' }] },
      weekly_schedule: { mon: [{ open: '09:00', close: '13:00' }, { open: '16:00', close: '19:00' }] },
    },
    accountUser: { email: 'test@example.com' }, accountPhoneFlash: null,
    cities: [], dias: DAYS, flash: null,
  });
  assert.match(html, /name="open_mon"[^>]*value="09:00"/);
  assert.match(html, /name="open2_mon"[^>]*value="16:00"/);
  assert.match(html, /name="confirm_real_schedule">/);
  assert.match(html, /<select class="inp" name="city" required>/);
  assert.doesNotMatch(html, /name="tipo_establecimiento"/);
});

test('profile asks pharmacies with an old city to select a catalog city', async () => {
  const html = await ejs.renderFile(path.join(__dirname, '..', 'views', 'panel', 'perfil.ejs'), {
    title: 'Perfil', active: 'cuenta', cssV: '1', jsV: '1', currentUser: null,
    pharmacy: { name: 'Farmacia', city: 'Otra' },
    accountUser: { email: 'test@example.com' }, accountPhoneFlash: null,
    cities: [{ name: 'Malabo' }, { name: 'Bata' }], dias: DAYS, flash: null,
  });
  assert.match(html, /La ciudad guardada no figura en la lista/);
  assert.match(html, /<option value="Malabo"/);
  assert.doesNotMatch(html, /<option value="Otra"/);
});

test('registration and profile accept only catalog cities and save the pharmacy type', async (t) => {
  const express = require('express');
  const db = require('../src/db');
  const auth = require('../src/auth');
  const mail = require('../src/mail');
  const storePath = require.resolve('express-mysql-session');
  require(storePath);
  const original = {
    query: db.query, listen: express.application.listen, store: require.cache[storePath].exports,
    findUserByEmail: auth.findUserByEmail, createUser: auth.createUser,
    notifyAdminNewPharmacy: mail.notifyAdminNewPharmacy,
    notifyPharmacyRegistered: mail.notifyPharmacyRegistered,
  };
  const writes = [];
  db.query = async (sql, params) => {
    if (sql.startsWith('SELECT * FROM cities')) return [{ name: 'Malabo' }, { name: 'Bata' }];
    if (sql.startsWith('SELECT * FROM pharmacies')) return [{ id: 'p1', name: 'Farmacia', city: 'Otra', demo_weekly_schedule: { mon: [] } }];
    if (/^\s*(INSERT|UPDATE)/.test(sql)) { writes.push({ sql, params }); return {}; }
    throw new Error(`Consulta inesperada: ${sql}`);
  };
  express.application.listen = () => {};
  require.cache[storePath].exports = (session) => function () { return new session.MemoryStore(); };
  auth.findUserByEmail = async () => null;
  auth.createUser = async () => {};
  mail.notifyAdminNewPharmacy = async () => {};
  mail.notifyPharmacyRegistered = async () => {};
  t.after(() => {
    db.query = original.query;
    express.application.listen = original.listen;
    require.cache[storePath].exports = original.store;
    auth.findUserByEmail = original.findUserByEmail;
    auth.createUser = original.createUser;
    mail.notifyAdminNewPharmacy = original.notifyAdminNewPharmacy;
    mail.notifyPharmacyRegistered = original.notifyPharmacyRegistered;
    delete require.cache[require.resolve('../app')];
  });
  const app = require('../app');
  const handler = (route) => app._router.stack.find((layer) => layer.route && layer.route.path === route && layer.route.methods.post).route.stack.at(-1).handle;
  const response = () => ({
    statusCode: 200,
    status(code) { this.statusCode = code; return this; },
    render(view, data) { this.view = view; this.data = data; return this; },
    redirect(url) { this.url = url; return this; },
  });
  const next = (error) => { throw error; };
  const registration = { legal_acceptance: '1', latitude: '1.83', longitude: '9.78', farmacia: 'Farmacia', city: 'Otra', nombre: 'Nombre', email: 'test@example.com', password: '12345678', license_number: '123', tipo_establecimiento: 'parafarmacia' };
  let res = response();
  await handler('/registro')({ body: registration }, res, next);
  assert.equal(res.statusCode, 400);
  assert.match(res.data.error, /ciudad disponible/);
  assert.equal(writes.length, 0);

  res = response();
  await handler('/registro')({ body: { ...registration, city: 'Bata' } }, res, next);
  assert.equal(res.statusCode, 400);
  assert.match(res.data.error, /barrio/);
  assert.equal(writes.length, 0);
  res = response();
  await handler('/registro')({ body: { ...registration, city: 'Malabo', street: '__other__', other_street: '  Ela   Nguema  ' } }, res, next);
  assert.equal(writes[0].params[7], 'Ela Nguema');
  assert.equal(res.view, 'registro-ok');
  assert.equal(writes[0].params[2], 'farmacia');
  assert.equal(writes[0].params[5], 'Malabo');
  assert.deepEqual(writes[0].params.slice(13, 15), [1.83, 9.78]);

  const currentUser = { pharmacy_id: 'p1', email: 'test@example.com' };
  res = response();
  await handler('/panel/perfil')({ body: { owner_name: 'Titular', name: 'Nuevo nombre', city: 'Otra', open_mon: '08:00', close_mon: '12:00' }, currentUser }, res, next);
  assert.equal(res.statusCode, 400);
  assert.equal(res.data.pharmacy.name, 'Nuevo nombre');
  assert.deepEqual(res.data.pharmacy.weekly_schedule.mon, [{ open: '08:00', close: '12:00' }]);
  assert.equal(writes.length, 1);

  res = response();
  await handler('/panel/perfil')({ body: { owner_name: 'Titular', name: 'Farmacia', city: 'Bata', street: 'Sin catalogar' }, currentUser }, res, next);
  assert.equal(res.statusCode, 400);
  assert.match(res.data.error, /barrio/);
  assert.equal(writes.length, 1);
  res = response();
  await handler('/panel/perfil')({ body: { owner_name: 'Titular', name: 'Farmacia', city: 'Bata', street: ' mondong ', tipo_establecimiento: 'parafarmacia' }, currentUser }, res, next);
  assert.equal(res.url, '/panel/perfil?ok=1');
  assert.equal(writes[1].params[5], 'farmacia');
  assert.equal(writes[1].params[7], 'Mondong');
  assert.equal(writes[1].params[8], 'Bata');
  assert.deepEqual(writes[1].params.slice(0, 4), [true, null, true, null]);
  await handler('/panel/perfil')({ body: { owner_name: 'Titular', name: 'Farmacia', city: 'Bata', street: 'Alep', latitude: '1.86', longitude: '9.76' }, currentUser }, response(), next);
  assert.deepEqual(writes[2].params.slice(0, 4), [true, 1.86, true, 9.76]);
});

test('los barrios se normalizan y Otro barrio requiere un nombre válido', () => {
  const barrio = require('../src/pharmacy-neighborhood');
  const areas = require('../public/js/areas');
  assert.equal(areas.length, 24);
  for (const area of areas) assert.equal(barrio('Bata', {street: area.barrio.toUpperCase()}), area.barrio);
  for (const other_street of ['', '  ', 'Otro barrio', '__other__', 'a'.repeat(256), ['Alep']]) {
    assert.equal(barrio('Bata', {street: '__other__', other_street}), '');
  }
  assert.equal(barrio('Bata', {street:'__other__', other_street:'ZONA   sanitaria'}), 'Zona Sanitaria');
  assert.equal(barrio('Bata', {street:'__other__', other_street:'Nuevo barrio'}), 'Nuevo barrio');
});

test('el panel permite completar el barrio sin impedir el acceso', async () => {
  const render = street => ejs.renderFile(path.join(__dirname,'..','views','panel','dashboard.ejs'), {
    title:'Panel', currentUser:{estado:'activa'}, pharmacy:{name:'Prueba',street,city:'Bata'}
  });
  const empty = await render('  ');
  assert.match(empty, /href="\/panel\/perfil#ubicacion-farmacia"/);
  assert.doesNotMatch(await render('Bikuy'), /Completar barrio/);
});
