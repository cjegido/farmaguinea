'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { parseScannedCode, scanAndResolveMedicine, createCrowdsourcedMedicine } = require('../src/barcodeScannerService');

function database(initial = []) {
  const rows = [...initial];
  return {
    rows,
    async query(sql, params) {
      if (sql.startsWith('SELECT')) return [rows.filter((row) => row.ean13 === params[0])];
      if (sql.includes('INSERT INTO global_medicines')) {
        if (rows.some((row) => row.ean13 === params[1])) {
          const error = new Error('duplicate'); error.code = 'ER_DUP_ENTRY'; throw error;
        }
        rows.push({
          id: params[0], ean13: params[1], country_origin: params[2], source: params[3],
          commercial_name: params[4], active_ingredients: params[5], normalized_search_text: params[6],
          manufacturer: params[7], dosage_form: params[8], requires_prescription: params[9],
          image_url: params[10], leaflet_url: params[11], is_verified: params[12],
        });
        return [{}];
      }
      throw new Error(`Consulta inesperada: ${sql}`);
    },
  };
}

test('validates EAN and extracts GS1 expiry and batch only at identifier boundaries', () => {
  assert.deepEqual(parseScannedCode('8470006582442'), { ean13: '8470006582442', expiryDate: null, batchNumber: null });
  assert.deepEqual(parseScannedCode(']d201084700065824421730020010ABC123'), {
    ean13: '8470006582442', expiryDate: '2030-02-28', batchNumber: 'ABC123',
  });
  assert.deepEqual(parseScannedCode('010847000658244210LOT171230\x1d17280229'), {
    ean13: '8470006582442', expiryDate: '2028-02-29', batchNumber: 'LOT171230',
  });
  assert.deepEqual(parseScannedCode('010847000658244210LOT17280229'), {
    ean13: '8470006582442', expiryDate: null, batchNumber: 'LOT17280229',
  });
  assert.throws(() => parseScannedCode('8470006582443'), /dígito de control/);
  assert.throws(() => parseScannedCode('010847000658244217300230'), /caducidad/);
  assert.throws(() => parseScannedCode('010847000658244299123'), /no compatible/);
});

test('local catalog takes precedence and retains scan-specific lot data', async () => {
  const db = database([{ ean13: '8470006582442', active_ingredients: '[{"name":"Paracetamol"}]', is_verified: 1 }]);
  const original = global.fetch;
  global.fetch = () => { throw new Error('No network call expected'); };
  try {
    const result = await scanAndResolveMedicine('01084700065824421730022810ABC', db);
    assert.equal(result.foundIn, 'LOCAL_DB');
    assert.equal(result.extractedBatchNumber, 'ABC');
    assert.equal(result.extractedExpiryDate, '2030-02-28');
    assert.deepEqual(result.medicine.active_ingredients, [{ name: 'Paracetamol' }]);
  } finally { global.fetch = original; }
});

test('CIMA result is confirmed by national code and cached without guessing origin', async () => {
  const db = database();
  const original = global.fetch;
  global.fetch = async (url) => {
    assert.match(url, /cima\.aemps\.es\/cima\/rest\/medicamento\?cn=658244$/);
    return { ok: true, json: async () => ({
      nombre: 'PARACETAMOL NORMON 500 mg', labtitular: 'Normon', receta: false,
      principiosActivos: [{ nombre: 'PARACETAMOL', cantidad: '500', unidad: 'mg' }],
      presentaciones: [{ cn: '658244', nombre: 'PARACETAMOL NORMON 500 mg, 20 comprimidos' }], docs: [], fotos: [],
    }) };
  };
  try {
    const result = await scanAndResolveMedicine('8470006582442', db);
    assert.equal(result.foundIn, 'CIMA_ES');
    assert.equal(result.medicine.commercial_name, 'PARACETAMOL NORMON 500 mg, 20 comprimidos');
    assert.equal(result.medicine.country_origin, null);
    assert.deepEqual(result.medicine.active_ingredients, [{ name: 'PARACETAMOL', dosage: '500 mg' }]);
    assert.equal(db.rows.length, 1);
    assert.equal((await scanAndResolveMedicine('8470006582442', db)).foundIn, 'LOCAL_DB');
  } finally { global.fetch = original; }
});

test('French third-party results are matched by presentation and not marked verified', async () => {
  const db = database();
  const original = global.fetch;
  global.fetch = async (url) => {
    assert.match(url, /medicaments-api\.giygas\.dev\/v1\/medicaments\?cip=3400927562396$/);
    return { ok: true, json: async () => ({
      cis: 60904643, elementPharmaceutique: 'CODOLIPRANE', titulaire: 'OPELLA',
      composition: [{ natureComposant: 'SA', denominationSubstance: 'PARACÉTAMOL', dosage: '500 mg' }],
      presentation: [{ cip13: 3400927562396, libelle: '16 comprimés' }], conditions: [],
    }) };
  };
  try {
    const result = await scanAndResolveMedicine('3400927562396', db);
    assert.equal(result.foundIn, 'BDPM_FR');
    assert.equal(result.medicine.commercial_name, 'CODOLIPRANE, 16 comprimés');
    assert.equal(result.medicine.is_verified, false);
    assert.equal(result.medicine.requires_prescription, null);
    assert.match(result.medicine.leaflet_url, /specid=60904643/);
  } finally { global.fetch = original; }
});

test('source errors are not mistaken for an unknown product', async () => {
  const db = database();
  const original = global.fetch;
  global.fetch = async () => { throw new Error('network'); };
  try {
    await assert.rejects(scanAndResolveMedicine('8470006582442', db), { code: 'SOURCE_UNAVAILABLE' });
    assert.equal(db.rows.length, 0);
  } finally { global.fetch = original; }
});

test('openFDA results must match the UPC and remain unverified', async () => {
  const db = database();
  const original = global.fetch;
  global.fetch = async (url) => {
    assert.match(url, /api\.fda\.gov\/drug\/ndc\.json/);
    return { ok: true, json: async () => ({
      meta: { results: { total: 1 } },
      results: [{ brand_name: 'Ejemplo', openfda: { upc: ['0311534157017'] },
        active_ingredients: [{ name: 'SUSTANCIA', strength: '15 mg' }], labeler_name: 'Laboratorio' }],
    }) };
  };
  try {
    const result = await scanAndResolveMedicine('0311534157017', db);
    assert.equal(result.foundIn, 'OPENFDA');
    assert.equal(result.medicine.is_verified, false);
    assert.equal(result.medicine.requires_prescription, null);
    assert.equal(result.medicine.normalized_search_text, 'ejemplo sustancia');
  } finally { global.fetch = original; }
});

test('ambiguous and mismatched source results are not cached', async () => {
  const db = database();
  const original = global.fetch;
  try {
    global.fetch = async () => ({ ok: true, json: async () => ({ meta: { results: { total: 2 } }, results: [{}, {}] }) });
    await assert.rejects(scanAndResolveMedicine('0311534157017', db), { code: 'AMBIGUOUS_SOURCE' });
    global.fetch = async () => ({ ok: true, json: async () => ({ results: [{ openfda: { upc: ['other'] } }] }) });
    await assert.rejects(scanAndResolveMedicine('0311534157017', db), { code: 'INVALID_SOURCE_DATA' });
    assert.equal(db.rows.length, 0);
  } finally { global.fetch = original; }
});

test('unknown GTIN falls back to crowdsourcing, which cannot claim verification', async () => {
  const db = database();
  const original = global.fetch;
  global.fetch = async () => ({ status: 404, ok: false });
  try {
    const result = await scanAndResolveMedicine('50017353500809', db);
    assert.deepEqual(result, {
      status: 'NOT_FOUND_NEEDS_CREATION', ean13: '50017353500809',
      extractedExpiryDate: null, extractedBatchNumber: null, detectedCountry: null,
    });
    const created = await createCrowdsourcedMedicine({
      ean13: result.ean13, commercial_name: 'Ejemplo', active_ingredients: [{ name: 'Paracetamol', dosage: '500 mg' }], is_verified: true,
    }, db);
    assert.equal(created.is_verified, false);
    assert.equal(created.source, 'PHARMACY_CROWDSOURCED');
    await assert.rejects(createCrowdsourcedMedicine({
      ean13: result.ean13, commercial_name: 'Duplicado', active_ingredients: [{ name: 'Otro' }],
    }, db), { code: 'MEDICINE_EXISTS' });
  } finally { global.fetch = original; }
});
