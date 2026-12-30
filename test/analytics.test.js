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

const audience = require('../src/audience');
const request = (headers={})=>({get:key=>headers[key],session:{}});
test('audiencia acepta solo etiquetas conocidas y separa ciudad elegida y estimada',()=>{
  const body={action:'start',source:'whatsapp',campaign:'bata_piloto'};
  const req=request({'cf-ipcountry':'GQ','cf-ipcity':'Malabo'});
  const cities=[{name:'Malabo'},{name:'Bata'}];
  assert.deepEqual(audience.counters(body,req,cities),[['aud_start','whatsapp|bata_piloto'],['aud_country','GQ'],['aud_city','ip|Malabo']]);
  req.session.selectedCity='Bata';
  assert.equal(audience.counters(body,req,cities)[2][1],'manual|Bata');
  for(const patch of [{source:'constructor'},{campaign:'consulta privada'},{action:'otro'}])
    assert.deepEqual(audience.counters({...body,...patch},req,cities),[]);
  for(const item of [{currentUser:{rol:'admin'}},{session:{agentVersion:1}},request({'user-agent':'Googlebot/2.1'}),request({'sec-purpose':'prefetch'})])
    assert.ok(audience.ignored(item));
  assert.equal(audience.ignored(request({'user-agent':'Chrome'})),false);
});

test('los reenvíos mantienen el canal y las recargas no duplican acciones de la pestaña',()=>{
  const script=fs.readFileSync(require.resolve('../public/js/audience.js'),'utf8');
  let now=1000, saved;
  const posted=[],listeners={};
  function page(search,privacy=false,excluded=false) {
    const window={addEventListener(){}};
    vm.runInNewContext(script,{window,document:{hidden:false,referrer:'',body:{dataset:{}},querySelector:()=>null,
      addEventListener:(type,fn)=>{listeners[type]=fn;}},
      location:{pathname:'/',search},navigator:{onLine:true,globalPrivacyControl:privacy},
      localStorage:{getItem:()=>excluded?"1":null},sessionStorage:{getItem:()=>saved,setItem:(_,v)=>{saved=v;}},
      Date:{now:()=>now},URLSearchParams,URL,fetch:async(url,options)=>posted.push(JSON.parse(options.body))});
    return window;
  }
  page('?utm_source=whatsapp&utm_campaign=bata_piloto');
  const w=page('?q=consulta-privada');
  w.fgAudience('results');w.fgAudience('results');
  listeners.click({target:{closest:()=>({hostname:'wa.me',pathname:'/123'})}});
  assert.deepEqual(posted.map(x=>x.action),['start','results','whatsapp']);
  assert.ok(posted.every(x=>x.source==='whatsapp' && x.campaign==='bata_piloto'));
  assert.doesNotMatch(saved+JSON.stringify(posted),/consulta-privada|123/);
  now+=31*60000;
  page('');
  assert.equal(posted[3].source,'directo');
  page('?utm_source=facebook',true);
  page('?utm_source=facebook',false,true);
  assert.equal(posted.length,4);
});
test('panel muestra canales y separa los totales anteriores de las sesiones',async()=>{
  const summary=audience.summary([
    {event_name:'page_view',dimension:'home',total:500},
    {event_name:'aud_start',dimension:'whatsapp|bata_piloto',total:11},
    {event_name:'aud_results',dimension:'whatsapp|bata_piloto',total:4},
    {event_name:'aud_city',dimension:'manual|Bata',total:6}]);
  assert.equal(summary.metrics.start,11);
  assert.equal(summary.tags[0].results,4);
  const html=await require('ejs').renderFile('views/admin/estadisticas.ejs',{
    title:'Estadísticas',adminCsrfToken:'test',period:7,audience:summary,
    totals:{visits:500},days:[{date:'2026-12-25',views:500,installs:0,sessions:11}],
    countries:[],devices:[],platforms:[],browsers:[],pages:[]
  });
  assert.match(html,/Piloto de Bata/);
  assert.match(html,/Bata · elegida/);
  assert.match(html,/Sesiones estimadas/);
});
