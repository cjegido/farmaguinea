'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const coordinates = require('../src/pharmacy-coordinates');
const search = require('../src/search');

class Element {
  constructor(tag) { this.tag = tag; this.children = []; this.isConnected = true; }
  querySelector(selector) { return selector === 'h1' ? this.heading : null; }
  appendChild(child) {
    this.children = this.children.filter(c => c !== child);
    this.children.push(child);
  }
  setAttribute() {}
  addEventListener(name, fn) { this[name] = fn; }
  text() { return [this.textContent, ...this.children.map(c => c.text())].join(' '); }
}

async function render(query, { permission = 'prompt', stored = '', accuracy = 10, fixture } = {}) {
  const data = fixture || {
    cities: [{ name: 'Bata', lat: 1.86, lon: 9.76 }],
    medications: ['Alpha', 'Beta', 'Alpha plus'].map((nombre_comercial,id) => ({id,nombre_comercial,activo:1,categoria:'dolor',laboratorio:'Ejemplo'})),
    pharmacies: ['Completa','Cercana','Agotada','Demo','Otra','SinGPS'].map((name,id) => ({
      name,id,street:id === 5 ? 'Bikuy' : 'Alep',city:id === 4 ? 'Malabo' : 'Bata',
      latitude:id === 5 ? null : 1.86,longitude:id === 0 ? 9.79 : 9.76,estado:id === 3 ? 'demo':'active'
    })),
    services: [{id:'s1',nombre:'Test de paludismo',sinonimos:['malaria']},{id:'s2',nombre:'Test de embarazo'}],
    offers: [{servicio_id:'s1',farmacia_id:0,precio_xaf:800,horario:'Lunes'},{servicio_id:'s2',farmacia_id:0},{servicio_id:'s1',farmacia_id:3}],
    availability: [[0,0],[0,1],[0,2],[1,0],[1,2],[2,1],[3,1],[4,1],[5,1]].map(([farmacia_id,medicine_id]) =>
      ({farmacia_id,medicine_id,is_available:farmacia_id !== 2,precio_xaf:medicine_id ? null : 500}))
  };
  const output = new Element('div'), home = new Element('section');
  home.heading = new Element('h1');
  const document = {
    body:{dataset:{}}, createElement: t => new Element(t), addEventListener() {},
    querySelector: s => s.includes('results') ? output : home
  };
  const window = { FarmaSearch:search, FarmaOffline:{loadWithMeta:async () => ({fresh:true,data})}, addEventListener() {} };
  let calls = 0;
  const navigator = {
    permissions:{query:async () => ({state:permission})},
    geolocation:{getCurrentPosition(fn) {
      calls++;
      fn({coords:{latitude:1.830188, longitude:9.779578, accuracy}});
    }}
  };
  const localStorage = new Map([['fg_offline_city','Bata'],['fg_search_area_v1:bata',stored]]);
  localStorage.getItem = localStorage.get.bind(localStorage);
  localStorage.setItem = localStorage.set.bind(localStorage);
  localStorage.removeItem = localStorage.delete.bind(localStorage);
  const context = vm.createContext({window,document,navigator,localStorage,URL,URLSearchParams,
    location:{pathname:'/',search:''}});
  for (const filename of ['areas','offline-page']) {
    vm.runInContext(fs.readFileSync(require.resolve('../public/js/' + filename), 'utf8'),context);
  }
  await new Promise(resolve => setImmediate(resolve));
  window.FarmaOfflinePages.search(new URLSearchParams(query));
  await new Promise(resolve => setImmediate(resolve));
  return { output, calls, localStorage };
}

test('la cobertura prima sobre distancia y se excluyen agotados, demos y otras ciudades', async () => {
  const {output,calls} = await render('q=Alpha&q=Beta');
  assert.equal(calls,0);
  const cards = output.children.find(e => e.className?.includes('pharmacy-results')).children;
  assert.equal(cards.length,3);
  assert.match(cards[0].text(),/Completa.*2 de 2/);
  assert.match(cards[1].text(),/Cercana.*1 de 2.*Sin disponibilidad publicada: Beta/);
  assert.doesNotMatch(output.text(),/Agotada|Demo|Otra/);
  const details = cards[0].children.find(e => e.tag === 'details');
  assert.ok(!details.open);
  assert.match(details.text(),/Más detalles.*500 XAF.*Precio a consultar/);
  assert.match(output.text(),/hasta el barrio/);
});

test('barrio recordado, sin pedir permiso y con 24 referencias', async () => {
  const {output,calls,localStorage} = await render('q=Beta',{stored:'Mondong',permission:'granted'});
  assert.equal(calls,0);
  assert.match(output.text(),/referencia de Mondong/);
  const picker = output.children.find(e => e.tag === 'details').children[1];
  assert.equal(picker.children.length,25);
  picker.value = 'Alep';
  picker.change();
  assert.equal(localStorage.get('fg_search_area_v1:bata'),'Alep');
  assert.match(output.text(),/160 m hasta el barrio/);
});

test('GPS autorizado: Mondong corregido, se omite la referencia si la lectura es imprecisa', async () => {
  const {output,calls} = await render('q=Beta',{permission:'granted'});
  assert.equal(calls,1);
  assert.match(output.text(),/Cerca de Mondong/);
  const uncertain = await render('q=Beta',{permission:'granted',accuracy:2000});
  assert.doesNotMatch(uncertain.output.text(),/Cerca de/);
});

test('captura de farmacia valida un par completo', () => {
  for (const [latitude,longitude] of [['',''],['0','0'],['1',null],['91','8'],['1','181'],['1abc','9']]) {
    assert.equal(coordinates({latitude,longitude}), null);
  }
  assert.deepEqual(coordinates({latitude:'1.83',longitude:'9.78'}),{latitude:1.83,longitude:9.78});
});

test('el servidor presenta una tarjeta por farmacia disponible y guarda las fichas en Más detalles', async () => {
  const meds = [{id:1,nombre_comercial:'Alpha'},{id:2,nombre_comercial:'Beta'}];
  const row = {farmacia_id:1,name:'Cercana',medicine_id:1,is_available:1,precio_xaf:500,street:'Alep',city:'Bata'};
  const full = {...row,farmacia_id:2,name:'Completa'};
  const rows = [row,full,{...full,medicine_id:2},{...row,farmacia_id:3,is_available:0},{...row,farmacia_id:4,is_demo:1}];
  const pharmacyResults = require('../src/pharmacyResults')(rows,meds,meds.map(m=>[m]),()=>null);
  assert.deepEqual(pharmacyResults.map(p=>p.name),['Completa','Cercana']);
  const html = await require('ejs').renderFile('views/medicamentos.ejs',{
    title:'Farmacias',q:'',queryTerms:['Alpha','Beta'],laboratorios:['Ejemplo'],location:null,
    contexto:{tipo:'texto'},resultados:meds,pharmacyResults,cities:[],nextPath:'/'
  });
  assert.doesNotMatch(html, /laboratory-filter|Filtrar (por )?laboratorio/);
  assert.equal(html.match(/<article class="pharmacy-result card">/g).length,2);
  assert.match(html,/Completa[\s\S]+Alep[\s\S]+500 XAF[\s\S]+2 de 2/);
  assert.match(html,/data-pharmacy-details>[\s\S]+Más detalles[\s\S]+Alpha[\s\S]+Beta/);
  assert.doesNotMatch(html.replace(/<details[\s\S]*?<\/details>/g,''),/pharmacy-medicine-row/);
});

test('las categorías y las búsquedas simples también muestran solo farmacias con stock', async () => {
  for (const query of ['categoria=dolor', 'q=Alpha']) {
    const {output} = await render(query);
    const cards = output.children.find(e => e.className?.includes('pharmacy-results')).children;
    assert.equal(cards.length, query === 'q=Alpha' ? 2 : 3);
    assert.doesNotMatch(output.text(), /Agotada|Sin disponibilidad guardada/);
    for (const card of cards) assert.match(card.text(), /Más detalles/);
  }
});

test('servicios por sinónimo, texto y búsquedas mixtas se agrupan por farmacia', async () => {
  for (const q of ['q=malaria','q=test','q=malaria&q=Beta']) {
    const {output} = await render(q);
    const cards = output.children.find(e => e.className?.includes('pharmacy-results')).children;
    assert.equal(cards.length, q.includes('Beta') ? 2 : 1);
    assert.match(cards[0].text(), /Completa.*Más detalles.*Test de paludismo.*Lunes/);
    assert.doesNotMatch(output.text(),/Demo|Agotada/);
    if (q === 'q=test') assert.match(cards[0].text(),/embarazo/);
    else assert.doesNotMatch(output.text(),/embarazo/);
    if (q.includes('Beta')) assert.match(cards[0].text(),/2 de 2/);
  }
});

test('la página de servicios muestra cada farmacia una vez y los servicios dentro de detalles',async () => {
  const services = [{id:'a',nombre:'Test rápido de paludismo'},{id:'b',nombre:'Medición de glucosa'}];
  const rows = services.map(s => ({medicine_id:s.id,farmacia_id:'p',name:'San Gabriel',city:'Bata',street:'Alep',is_available:1,precio_xaf:500}));
  const pharmacies = require('../src/pharmacyResults')(rows,services,[],()=>null);
  const html = await require('ejs').renderFile('views/servicios.ejs',{title:'Servicios',q:'',pharmacies,location:null,cities:[],nextPath:'/servicios'});
  assert.equal(html.match(/<article /g).length,1);
  assert.match(html,/San Gabriel[\s\S]+Alep[\s\S]+500 XAF[\s\S]+Más detalles[\s\S]+paludismo[\s\S]+glucosa/);
  assert.doesNotMatch(html.replace(/<details[\s\S]*?<\/details>/g,''),/paludismo|glucosa/);
});

test('Bata: cada una de las diez búsquedas devuelve ambas farmacias con precios distintos', async () => {
  const fixture = require('../public/js/prueba-bata');
  assert.equal(fixture.medications.length,10);
  assert.equal(fixture.availability.length,20);
  for (const m of fixture.medications) {
    const {output} = await render(new URLSearchParams({q:m.nombre_comercial+' '+m.concentracion}), {fixture});
    const cards = output.children.find(e=>e.className?.includes('pharmacy-results')).children;
    assert.equal(cards.length,2);
    const prices = fixture.availability.filter(r=>r.medicine_id===m.id);
    assert.notEqual(prices[0].precio_xaf,prices[1].precio_xaf);
    for (const [i,p] of fixture.pharmacies.entries()) {
      const card = cards.find(c=>c.text().includes(p.name));
      assert.ok(card.text().includes(prices[i].precio_xaf.toLocaleString('fr-FR')));
    }
  }
});

test('todas las fichas usan el barrio de su ciudad y conservan el GPS del local', () => {
  const resolve = require('../src/pharmacy-location');
  const areas = require('../public/js/areas');
  assert.equal(areas.length,24);
  for (const area of areas) {
    const p = resolve({city:'Bata',street:area.barrio.toUpperCase(),latitude:null,longitude:null});
    assert.equal(p.locationSource,'neighborhood');
    assert.deepEqual([p.latitude,p.longitude],[area.lat,area.lng]);
  }
  const silbia = resolve({city:'Bata',street:' Mondong ',latitude:'0',longitude:'0'});
  assert.deepEqual([silbia.latitude,silbia.longitude],[1.830188,9.779578]);
  const moved = resolve({...silbia,street:'Comandachina'});
  assert.deepEqual([moved.latitude,moved.longitude],[1.85332,9.77902]);
  assert.equal(resolve({...silbia,city:'Malabo'}).locationSource,null);
  assert.equal(resolve({city:'Bata',address:'Mondong'}).locationSource,'neighborhood');
  assert.equal(resolve({city:'Bata',street:'Otro',address:'Mondong'}).locationSource,null);
  const gps = resolve({city:'Bata',street:'Mondong',latitude:'1.83',longitude:'9.78'});
  assert.deepEqual([gps.latitude,gps.longitude,gps.locationSource],[1.83,9.78,'gps']);
});

test('un enlace antiguo con laboratorio conserva todas las farmacias disponibles', async () => {
  const {output} = await render('q=Alpha&laboratorio=Otro');
  assert.doesNotMatch(output.text(), /Filtrar (por )?laboratorio/);
  assert.match(output.text(), /Completa/);
  assert.match(output.text(), /Cercana/);
});

test('el selector solo estima el barrio cuando hay una referencia cercana inequívoca', () => {
  const window = {};
  vm.runInNewContext(fs.readFileSync(require.resolve('../public/js/areas'),'utf8'), {window});
  const estimate = window.FarmaNearbyArea;
  const distances = area => area.barrio === 'Mondong' ? 0.2 : 1;
  assert.equal(estimate('Bata',20,distances).barrio,'Mondong');
  assert.equal(estimate('',20,distances).ciudad,'Bata');
  assert.equal(estimate('Malabo',20,distances),null);
  assert.equal(estimate('Bata',900,distances),null);
  assert.equal(estimate('Bata',20,a=>a.barrio === 'Mondong' ? 0.2 : 0.22),null);
  assert.equal(estimate('Bata',20,a=>a.barrio === 'Mondong' ? 1.2 : 3),null);
});
