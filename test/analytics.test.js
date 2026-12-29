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

test('normalizes Cloudflare country codes and rejects missing or non-country markers', () => {
  assert.equal(analytics.countryCode('gq'), 'GQ');
  assert.equal(analytics.countryCode('XX'), null);
  assert.equal(analytics.countryCode(''), null);
  assert.equal(analytics.countryCode('Equatorial Guinea'), null);
});

const vm = require('node:vm');
const fs = require('node:fs');
const client = fs.readFileSync(require.resolve('../public/js/app.js'), 'utf8');

function outcomePage(pathname, saved = {}, navigation = 'navigate') {
  function element() {
    const listeners = {};
    return {
      children: [],
      addEventListener(type, fn) { (listeners[type] ||= []).push(fn); },
      emit(type, data = {}) { for (const fn of listeners[type] || []) fn(data); },
      append(...items) { this.children.push(...items); },
      appendChild(child) { this.append(child); },
      replaceChildren() { this.children = []; },
      setAttribute() {},
      remove() { this.removed = true; },
    };
  }
  let clock = 1800000000000;
  const timers = new Set();
  const window = Object.assign(element(), {
    location: { pathname },
    performance: { getEntriesByType: () => [{type:navigation}] },
    setTimeout(fn) { timers.add(fn); return fn; },
    clearTimeout(fn) { timers.delete(fn); },
  });
  const document = Object.assign(element(), {
    body:element(), hidden:false, createElement:element,
    querySelector: () => null, querySelectorAll: () => [],
    getElementById(id) { return this.body.children.find(c => c.id === id && !c.removed); },
  });
  const storage = {
    getItem: key => saved[key] || null,
    setItem(key, value) { saved[key] = value; },
    removeItem(key) { delete saved[key]; },
  };
  vm.runInNewContext(client, {
    window, document, navigator:{onLine:false}, Date:{now:() => clock},
    localStorage:storage,sessionStorage:storage,
  });
  return {
    window, document,
    details(open = true) {
      document.emit('toggle', {target:{matches:s => s === 'details[data-pharmacy-details]',open,isConnected:true}});
    },
    contact() { document.emit('click', {target:{closest:s => s === 'a[data-pharmacy-contact]'}}); },
    run(ms = 2000) { clock += ms; for (const fn of [...timers]) {timers.delete(fn); fn();} },
    prompt: () => document.getElementById('fg-search-outcome'),
  };
}

test('solo abrir Más detalles activa la pregunta sin búsquedas previas y permite compartir tras el sí', () => {
  const p = outcomePage('/');
  p.window.emit('pageshow');
  p.details(false);
  p.run();
  assert.equal(p.prompt(), undefined);
  p.details();
  p.run();
  const actions = p.prompt().children[2];
  actions.children[0].emit('click');
  assert.equal(actions.children[0].textContent, 'Compartir FarmaGuinea');
  p.prompt().children[3].emit('click');
  p.run(15 * 86400000);
  p.details();
  p.run();
  assert.equal(p.prompt(), undefined);
});

test('contactar requiere salir y volver y los eventos duplicados no abren dos avisos', () => {
  const p = outcomePage('/farmacias/p1', {fg_search_outcome_v1:'{"ready":true,"searches":[1,2,3]}'});
  p.window.emit('pageshow');
  p.contact();
  p.window.emit('focus');
  p.run();
  assert.equal(p.prompt(), undefined);
  p.document.hidden = true;
  p.document.emit('visibilitychange');
  p.run();
  assert.equal(p.prompt(), undefined);
  p.document.hidden = false;
  p.document.emit('visibilitychange');
  p.window.emit('focus');
  p.run();
  assert.equal(p.document.body.children.length, 1);
  p.prompt().children[3].emit('click');
  p.details();
  p.run();
  assert.equal(p.prompt(), undefined);
});

test('WhatsApp en la ficha del medicamento admite retorno por foco o historial', () => {
  const p = outcomePage('/medicamentos/m1');
  p.contact();
  p.window.emit('blur');
  p.window.emit('focus');
  p.run();
  assert.ok(p.prompt());
  const saved = {};
  const previous = outcomePage('/farmacias/p1', saved);
  previous.contact();
  previous.window.emit('pagehide');
  const restored = outcomePage('/farmacias/p1', saved, 'back_forward');
  restored.window.emit('pageshow');
  restored.run();
  assert.ok(restored.prompt());
});

test('un clic sin salida inmediata caduca y cambiar de pestaña no activa el aviso', () => {
  const p = outcomePage('/farmacias/p1');
  p.contact();
  p.run(31000);
  p.window.emit('blur');
  p.window.emit('focus');
  p.run();
  assert.equal(p.prompt(), undefined);
});
