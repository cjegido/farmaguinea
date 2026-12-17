'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const analytics = require('../src/analytics');

test('maps public paths to coarse analytics labels without recording identifiers', () => {
  assert.equal(analytics.publicPageKey('/'), 'home');
  assert.equal(analytics.publicPageKey('/medicamentos'), 'medicine_search');
  assert.equal(analytics.publicPageKey('/medicamentos/private-med-id'), 'medicine_detail');
  assert.equal(analytics.publicPageKey('/farmacias/private-pharmacy-id'), 'pharmacy_profile');
  assert.equal(analytics.publicPageKey('/selema'), null);
  assert.equal(analytics.publicPageKey('/api/medicamentos'), null);
});

test('accepts only known client-side usage events', () => {
  assert.equal(analytics.clientEvent('pwa_installed'), 'pwa_installed');
  assert.equal(analytics.clientEvent('search_submitted'), 'search_submitted');
  assert.equal(analytics.clientEvent('Paracetamol'), null);
  assert.equal(analytics.clientEvent({ event: 'pwa_installed' }), null);
});
