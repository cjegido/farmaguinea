'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { validateBatch, saveBatch } = require('../src/inventory');
const { validateProduct, saveProduct } = require('../src/pharmacy-products');

const now = Date.parse('2026-12-18T12:00:00Z');
const batch = {
  id: '00000000-0000-4000-8000-000000000001', pharmacyId: 'ph1',
  code: '8470006582442', catalogId: 'm1',
  medicine: { name: 'Paracetamol', ingredient: 'Paracetamol', dosage: '500 mg' },
  batchNumber: 'A', expiryDate: '2030-12-31', quantity: 3, price: '50.00',
  updatedAt: new Date(now).toISOString(),
};

test('batch validation rejects wrong pharmacy, invalid dates, quantities and device clocks', () => {
  assert.equal(validateBatch(batch, 'ph1', now).ean13, batch.code);
  assert.throws(() => validateBatch(batch, 'ph2', now), { code: 'WRONG_PHARMACY' });
  assert.throws(() => validateBatch({ ...batch, expiryDate: '2030-02-30' }, 'ph1', now), { code: 'INVALID_EXPIRY' });
  assert.throws(() => validateBatch({ ...batch, quantity: -1 }, 'ph1', now), { code: 'INVALID_QUANTITY' });
  assert.throws(() => validateBatch({ ...batch, price: '1.999' }, 'ph1', now), { code: 'INVALID_PRICE' });
  assert.throws(() => validateBatch({ ...batch, updatedAt: new Date(now + 301000).toISOString() }, 'ph1', now), { code: 'INVALID_CLOCK' });
});

function fakePool(existing) {
  const calls = [];
  const conn = {
    async query(sql) {
      calls.push(sql);
      if (sql.startsWith('SELECT id FROM pharmacies')) return [[{ id: 'ph1' }]];
      if (sql.startsWith('SELECT *, DATE_FORMAT')) return [[existing]];
      if (sql.startsWith('SELECT * FROM global_medicines')) return [[{
        id: 'global1', commercial_name: 'Paracetamol',
        active_ingredients: '[{"name":"Paracetamol","dosage":"500 mg"}]',
      }]];
      if (sql.startsWith('SELECT medication_id FROM global_medicine_catalog_links')) return [[{ medication_id: 'm1' }]];
      throw new Error(`Consulta inesperada: ${sql}`);
    },
    async beginTransaction() { calls.push('BEGIN'); },
    async commit() { calls.push('COMMIT'); },
    async rollback() { calls.push('ROLLBACK'); },
    release() { calls.push('RELEASE'); },
  };
  return { calls, async getConnection() { return conn; } };
}

test('a pharmacy cannot update a batch owned by another pharmacy', async () => {
  const pool = fakePool({ pharmacy_id: 'ph2' });
  await assert.rejects(saveBatch(pool, 'ph1', { ...batch, updatedAt: new Date().toISOString() }), { code: 'BATCH_NOT_FOUND' });
  assert.ok(pool.calls.includes('ROLLBACK'));
  assert.ok(!pool.calls.some((sql) => sql.startsWith('UPDATE') || sql.startsWith('INSERT')));
});

test('an older offline update is rejected without overwriting the newer batch', async () => {
  const updated = Date.now() - 2000;
  const pool = fakePool({ pharmacy_id: 'ph1', medicine_id: 'global1', client_ms: updated + 1000 });
  await assert.rejects(saveBatch(pool, 'ph1', { ...batch, updatedAt: new Date(updated).toISOString() }), { code: 'STALE_BATCH' });
  assert.ok(pool.calls.includes('ROLLBACK'));
  assert.ok(!pool.calls.some((sql) => sql.startsWith('UPDATE') || sql.startsWith('INSERT')));
});

test('retrying an already saved update does not write or publish again', async () => {
  const updated = Date.now() - 1000;
  const pool = fakePool({
    pharmacy_id: 'ph1', medicine_id: 'global1', client_ms: updated,
    batch_number: 'A', expiry_iso: '2030-12-31', stock_quantity: 3, unit_price_xaf: '50.00',
  });
  const result = await saveBatch(pool, 'ph1', { ...batch, updatedAt: new Date(updated).toISOString() });
  assert.deepEqual(result, { publishedMedicineId: null });
  assert.ok(pool.calls.includes('COMMIT'));
  assert.ok(!pool.calls.some((sql) => sql.startsWith('UPDATE') || sql.startsWith('INSERT')));
});

test('offline product data cannot silently replace a different catalog product', async () => {
  const pool = fakePool({ pharmacy_id: 'ph1', medicine_id: 'global1', client_ms: Date.now() - 2000 });
  const input = {
    ...batch, updatedAt: new Date().toISOString(),
    medicine: { ...batch.medicine, additionalIngredients: [{ name: 'Otro ingrediente', dosage: '10 mg' }] },
  };
  await assert.rejects(saveBatch(pool, 'ph1', input), { code: 'MEDICINE_CHANGED' });
  assert.ok(pool.calls.includes('ROLLBACK'));
});

const product = {
  kind: 'product', id: '00000000-0000-4000-8000-000000000002', pharmacyId: 'ph1',
  category: 'leche', brand: 'Marca', presentation: 'Caja 400 g', hasExpiry: true,
  expiryDate: '2030-12-31', quantity: 3, price: '1500', updatedAt: new Date(now).toISOString(),
};

test('non-medicines require a standard category, presentation and appropriate expiry', () => {
  assert.equal(validateProduct(product, 'ph1', now).categoryInfo.name, 'Leche');
  assert.throws(() => validateProduct({ ...product, category: 'otro' }, 'ph1', now), { code: 'INVALID_CATEGORY' });
  assert.throws(() => validateProduct({ ...product, hasExpiry: false, expiryDate: null }, 'ph1', now), { code: 'INVALID_EXPIRY' });
  assert.throws(() => validateProduct({ ...product, category: 'preservativos', hasExpiry: false, expiryDate: null }, 'ph1', now), { code: 'INVALID_EXPIRY' });
  assert.throws(() => validateProduct({ ...product, expiryDate: '2030-02-30' }, 'ph1', now), { code: 'INVALID_EXPIRY' });
  assert.throws(() => validateProduct({ ...product, brand: '  ' }, 'ph1', now), { code: 'INVALID_PRODUCT' });
  assert.throws(() => validateProduct({ ...product, price: '1e3' }, 'ph1', now), { code: 'INVALID_PRICE' });
  assert.throws(() => validateProduct(product, 'ph2', now), { code: 'WRONG_PHARMACY' });
  assert.equal(validateProduct({ ...product, category: 'tiritas', hasExpiry: false, expiryDate: null }, 'ph1', now).expiryDate, null);
});

function fakeProductPool(existing) {
  const calls = [];
  const conn = {
    async query(sql, params) {
      calls.push({ sql, params });
      if (sql.startsWith('SELECT id FROM pharmacies')) return [[{ id: 'ph1' }]];
      if (sql.startsWith('SELECT *, DATE_FORMAT')) return [existing ? [existing] : []];
      if (sql.startsWith('INSERT') || sql.startsWith('UPDATE')) return [{ affectedRows: 1 }];
      throw new Error(`Consulta inesperada: ${sql}`);
    },
    async beginTransaction() { calls.push({ sql: 'BEGIN' }); },
    async commit() { calls.push({ sql: 'COMMIT' }); },
    async rollback() { calls.push({ sql: 'ROLLBACK' }); },
    release() { calls.push({ sql: 'RELEASE' }); },
  };
  return { calls, async getConnection() { return conn; } };
}

test('saving a product atomically creates its own searchable presentation and pharmacy stock', async () => {
  const pool = fakeProductPool(null);
  await saveProduct(pool, 'ph1', { ...product, updatedAt: new Date().toISOString() });
  const catalog = pool.calls.find((call) => call.sql.startsWith('INSERT INTO medications'));
  const stock = pool.calls.find((call) => call.sql.startsWith('INSERT INTO pharmacy_products'));
  assert.match(catalog.params[1], /Leche · Marca · Caja 400 g/);
  assert.equal(catalog.params[0], stock.params[2]);
  assert.equal(stock.params[1], 'ph1');
  assert.ok(pool.calls.some((call) => call.sql === 'COMMIT'));
});

test('product updates reject other pharmacies and stale offline changes', async () => {
  const updated = Date.now() - 2000;
  const input = { ...product, updatedAt: new Date(updated).toISOString() };
  for (const [existing, code] of [
    [{ pharmacy_id: 'ph2' }, 'PRODUCT_NOT_FOUND'],
    [{ pharmacy_id: 'ph1', client_ms: updated + 1 }, 'STALE_PRODUCT'],
  ]) {
    const pool = fakeProductPool(existing);
    await assert.rejects(saveProduct(pool, 'ph1', input), { code });
    assert.ok(pool.calls.some((call) => call.sql === 'ROLLBACK'));
    assert.ok(!pool.calls.some((call) => /^(UPDATE|INSERT)/.test(call.sql)));
  }
});

test('retrying the same product update is idempotent', async () => {
  const updated = Date.now() - 1000;
  const pool = fakeProductPool({
    pharmacy_id: 'ph1', client_ms: updated, category: product.category, brand: product.brand,
    presentation: product.presentation, expiry_iso: product.expiryDate, stock_quantity: 3, unit_price_xaf: '1500.00',
  });
  await saveProduct(pool, 'ph1', { ...product, updatedAt: new Date(updated).toISOString() });
  assert.ok(pool.calls.some((call) => call.sql === 'COMMIT'));
  assert.ok(!pool.calls.some((call) => /^(UPDATE|INSERT)/.test(call.sql)));
});
