'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { validateBatch, saveBatch } = require('../src/inventory');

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
