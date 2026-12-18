'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const search = require('../src/search');

test('multi-term medicine search combines matches without duplicates', () => {
  const medications = [
    { id: 'm1', nombre_comercial: 'Paracetamol', principio_activo: ['Paracetamol'], activo: 1 },
    { id: 'm2', nombre_comercial: 'Ibuprofeno', principio_activo: ['Ibuprofeno'], activo: 1 },
    { id: 'm3', nombre_comercial: 'Paracetamol Forte', principio_activo: ['Paracetamol'], activo: 1 },
    { id: 'm4', nombre_comercial: 'Paracetamol inactivo', principio_activo: ['Paracetamol'], activo: 0 },
  ];

  const results = search.combineMedicationResults([
    search.searchMedications(medications, 'paracetamol'),
    search.searchMedications(medications, 'ibuprofeno'),
    search.searchMedications(medications, 'PARACETAMOL'),
  ]);

  assert.deepEqual(results.map((medication) => medication.id), ['m1', 'm3', 'm2']);
});

test('medicine suggestions prioritize matching commercial names', () => {
  const medications = [
    { id: 'm1', nombre_comercial: 'Buscapina Compositum', principio_activo: ['Paracetamol'], activo: 1 },
    { id: 'm2', nombre_comercial: 'Paracetamol 500mg', principio_activo: ['Paracetamol'], activo: 1 },
    { id: 'm3', nombre_comercial: 'Efferalgan', principio_activo: ['Paracetamol'], activo: 1 },
  ];

  const suggestions = search.searchMedicationSuggestions(medications, 'para', 2);

  assert.deepEqual(suggestions.map((medication) => medication.id), ['m2', 'm1']);
});

test('medicine searches can combine name or active ingredient with concentration', () => {
  const medications = [
    { id: 'm1', nombre_comercial: 'Paracetamol', concentracion: '500mg', principio_activo: ['Paracetamol'], activo: 1 },
    { id: 'm2', nombre_comercial: 'Paracetamol', concentracion: '1 g', principio_activo: ['Paracetamol'], activo: 1 },
    { id: 'm3', nombre_comercial: 'Efferalgan', concentracion: '500 mg', principio_activo: ['Paracetamol'], activo: 1 },
    { id: 'm4', nombre_comercial: 'Paracetamol', concentracion: '1500mg', principio_activo: ['Paracetamol'], activo: 1 },
  ];

  assert.deepEqual(search.searchMedications(medications, 'paracetamol 500 mg').map((m) => m.id), ['m3', 'm1']);
  assert.deepEqual(search.searchMedications(medications, 'paracetamol 500mg').map((m) => m.id), ['m1']);
  assert.deepEqual(search.searchMedications(medications, 'paracetamol 250 mg'), []);
});

test('non-medicines can be found by standard category and brand', () => {
  const products = [
    { id: 'p1', nombre_comercial: 'Pañales · Marca Uno · Paquete 20', principio_activo: [], activo: 1 },
    { id: 'p2', nombre_comercial: 'Compresas · Marca Dos · Paquete 12', principio_activo: [], activo: 1 },
  ];
  assert.deepEqual(search.searchMedications(products, 'panales').map((item) => item.id), ['p1']);
  assert.deepEqual(search.searchMedications(products, 'compresas marca dos').map((item) => item.id), ['p2']);
  assert.deepEqual(search.medicationsForPrincipios(products, ['paracetamol']), []);
});
