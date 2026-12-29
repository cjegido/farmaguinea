'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const ejs = require('ejs');

const views = path.join(__dirname, '..', 'views');
const categories = { analgesico_fiebre: 'Dolor y fiebre' };
const common = {
  title: 'Test',
  active: 'buscar',
  cssV: '1',
  jsV: '1',
  categorias: categories,
  laboratorios: [],
  selectedLaboratory: '',
  adminCsrfToken: 'test-csrf-token',
  startStep: 1,
  waLink: () => null,
};

test('medicine search keeps results compact and never renders quantity', async () => {
  const medication = {
    id: 'm1',
    nombre_comercial: 'Paracetamol',
    concentracion: '500 mg',
    principio_activo: ['Paracetamol'],
    forma: 'comprimido',
    categoria: 'analgesico_fiebre',
    requiere_receta: 0,
  };
  const pharmacies = [
    { farmacia_id: 'p1', name: 'Farmacia Uno', city: 'Malabo', is_available: 1, precio_xaf: 1200, is_demo: 0, cantidad: 98765 },
    { farmacia_id: 'p2', name: 'Farmacia Dos', city: 'Bata', is_available: 0, precio_xaf: 50, unidad_precio: 'tira', is_demo: 1, cantidad: 0 },
    { farmacia_id: 'p3', name: 'Farmacia Tres', city: 'Bata', is_available: 1, precio_xaf: 1500, is_demo: 0, cantidad: 3 },
  ];
  const html = await ejs.renderFile(path.join(views, 'medicamentos.ejs'), {
    ...common,
    q: 'paracetamol',
    sintoma: '',
    categoria: '',
    contexto: { tipo: 'texto', q: 'paracetamol' },
    resultados: [medication],
    stockByMedicine: { m1: pharmacies },
    pharmacyResults: pharmacies.map((stock) => ({
      id: stock.farmacia_id,
      name: stock.name,
      city: stock.city,
      estadoCalc: { status: 'unknown', label: 'Horario no indicado', detail: '', onDuty: false },
      availableCount: Number(stock.is_available) === 1 ? 1 : 0,
      medicines: [{ medicine: medication, stock }],
    })),
    location: { city: 'Malabo', source: 'manual' },
    cities: [{ name: 'Malabo' }, { name: 'Bata' }],
    nextPath: '/medicamentos?q=paracetamol',
  });

  for (const pharmacy of pharmacies) assert.match(html, new RegExp(pharmacy.name));
  assert.match(html, /No disponible/);
  assert.match(html, /1200 XAF/);
  assert.match(html, /<span class="demo-badge">Simulado<\/span>/);
  assert.match(html, /50 XAF \/ tira/);
  assert.match(html, /Los datos simulados son ejemplos/);
  assert.doesNotMatch(html, /Ordenadas por|Algunas disponibilidades|coincidencia\(s\)|class="chips"/);
  assert.doesNotMatch(html, /98765/);
});

test('medicine category filters remain available when browsing the catalog', async () => {
  const html = await ejs.renderFile(path.join(views, 'medicamentos.ejs'), {
    ...common,
    q: '',
    sintoma: '',
    categoria: '',
    contexto: null,
    resultados: [],
    stockByMedicine: {},
    pharmacyResults: [],
    location: null,
    cities: [],
    nextPath: '/medicamentos',
  });

  assert.match(html, /class="chips"/);
  assert.match(html, />Todos<\/a>/);
});

test('a non-medicine is identified as a product in search and its detail page', async () => {
  const product = {
    id: 'pr1', nombre_comercial: 'Leche · Marca · Caja 400 g', principio_activo: [],
    laboratorio: 'Marca', presentacion: 'Caja 400 g', activo: 1, is_product: 1,
  };
  const html = await ejs.renderFile(path.join(views, 'medicamentos.ejs'), {
    ...common, q: '', sintoma: '', categoria: '', contexto: null, resultados: [product],
    stockByMedicine: {}, pharmacyResults: [], location: null, cities: [], nextPath: '/medicamentos',
  });
  assert.match(html, /Leche · Marca · Caja 400 g/);
  assert.match(html, /<span class="tag">Producto<\/span>/);
  const detail = await ejs.renderFile(path.join(views, 'medicamento.ejs'), {
    ...common, med: product, stock: [],
  });
  assert.match(detail, /<dt>Marca<\/dt><dd>Marca<\/dd>/);
  assert.doesNotMatch(detail, /<dt>Laboratorio<\/dt>/);
});

test('medicine results are grouped into one compact list per pharmacy', async () => {
  const medications = [
    { id: 'm1', nombre_comercial: 'Paracetamol', concentracion: '500 mg', principio_activo: ['Paracetamol'], forma: 'comprimido' },
    { id: 'm2', nombre_comercial: 'Ibuprofeno', concentracion: '400 mg', principio_activo: ['Ibuprofeno'], forma: 'comprimido' },
    { id: 'm3', nombre_comercial: 'Dalsy', concentracion: '20 mg/ml', principio_activo: ['Ibuprofeno'], forma: 'jarabe' },
    { id: 'm4', nombre_comercial: 'Espidifen', concentracion: '600 mg', principio_activo: ['Ibuprofeno'], forma: 'sobre' },
  ];
  const pharmacyResults = [
    {
      id: 'p1',
      name: 'Farmacia Uno',
      city: 'Malabo',
      estado: 'demo',
      estadoCalc: { status: 'open', label: 'Abierta', detail: 'Cierra a las 20:00', onDuty: false },
      medicines: [
        { medicine: medications[0], stock: { is_available: 1, precio_xaf: 1200, is_demo: 0 } },
        { medicine: medications[1], stock: { is_available: 0, precio_xaf: 900, is_demo: 0 } },
        { medicine: medications[2], stock: { is_available: 1, precio_xaf: 1300, is_demo: 0 } },
        { medicine: medications[3], stock: { is_available: 1, precio_xaf: 1400, is_demo: 0 } },
      ],
    },
    {
      id: 'p2',
      name: 'Farmacia Dos',
      city: 'Bata',
      estadoCalc: { status: 'closed', label: 'Cerrada', detail: 'Abre mañana a las 08:00', onDuty: false },
      medicines: [{ medicine: medications[0], stock: { is_available: 1, precio_xaf: 1500, is_demo: 0 } }],
    },
  ];
  const html = await ejs.renderFile(path.join(views, 'medicamentos.ejs'), {
    ...common,
    q: '',
    sintoma: '',
    categoria: '',
    contexto: { tipo: 'texto', q: '“Paracetamol” + “Ibuprofeno”' },
    resultados: medications,
    stockByMedicine: {},
    pharmacyResults,
    location: null,
    cities: [],
    nextPath: '/medicamentos?q=Paracetamol&q=Ibuprofeno',
  });

  assert.equal((html.match(/class="pharmacy-result card"/g) || []).length, 2);
  assert.equal((html.match(/class="pharmacy-medicine-row"/g) || []).length, 5);
  const visibleListStart = html.indexOf('<ul class="pharmacy-medicine-list">');
  const collapsedListStart = html.indexOf('<details class="pharmacy-more">');
  const visibleRows = html.slice(visibleListStart, collapsedListStart);
  assert.equal((visibleRows.match(/class="pharmacy-medicine-row"/g) || []).length, 3);
  assert.match(html, /Ver todos \(1 más\)/);
  assert.match(html, /Farmacia Uno/);
  assert.match(html, /Farmacia de prueba/);
  assert.match(html, /pharmacy-status--open/);
  assert.match(html, /pharmacy-status--closed/);
  assert.match(html, /Ibuprofeno/);
  assert.doesNotMatch(html, /\d+\/\d+ disponibles/);
});

test('home medicine search exposes accessible, selectable suggestions', async () => {
  const html = await ejs.renderFile(path.join(views, 'home.ejs'), {
    ...common,
    maxSearchTerms: 5,
    location: null,
    nextPath: '/',
    cities: [],
    services: [],
    ailments: [],
    pharmacies: [],
    stats: { pharmacies: 0, medications: 0, cities: 0 },
    currentUser: null,
  });

  assert.match(html, /aria-autocomplete="list"/);
  assert.match(html, /id="medicine-search-suggestions"[^>]*role="listbox"/);
  assert.doesNotMatch(html, /Elige una sugerencia o escribe el medicamento/);
  assert.match(html, /data-city-filter/);
  assert.match(html, /data-use-location/);
});

test('multi-medicine results identify every requested search term', async () => {
  const html = await ejs.renderFile(path.join(views, 'medicamentos.ejs'), {
    ...common,
    q: '',
    sintoma: '',
    categoria: '',
    contexto: { tipo: 'texto', q: '“Paracetamol” + “Ibuprofeno”' },
    resultados: [],
    stockByMedicine: {},
    pharmacyResults: [],
    pharmacyMatchCount: 0,
    hasDemoStock: false,
    location: null,
    cities: [],
    nextPath: '/medicamentos?q=Paracetamol&q=Ibuprofeno',
  });

  assert.doesNotMatch(html, /coincidencia\(s\)|class="chips"/);
});

test('public header leaves pharmacy account access in its dedicated portal', async () => {
  const header = await ejs.renderFile(path.join(views, 'partials', 'header.ejs'), {
    ...common,
    currentUser: null,
  });
  const portal = await ejs.renderFile(path.join(views, 'publica.ejs'), common);

  assert.doesNotMatch(header, /href="\/acceder"|href="\/registro"/);
  assert.match(header, /href="\/publica"/);
  assert.match(header, />Acceso de farmacias<\/a>/);
  assert.match(portal, /Acceso de farmacias/);
  assert.match(portal, /Iniciar sesión o crear cuenta/);
  assert.match(portal, /href="\/acceder">Iniciar sesión<\/a>/);
  assert.match(portal, /href="\/registro">Crear cuenta de farmacia<\/a>/);
});

test('pharmacy and admin login offer password recovery', async () => {
  const pharmacy = await ejs.renderFile(path.join(views, 'acceder.ejs'), {
    ...common, currentUser: null, error: null, next: '',
  });
  const admin = await ejs.renderFile(path.join(views, 'admin', 'login.ejs'), {
    ...common, error: null,
  });
  assert.match(pharmacy, /href="\/recuperar-contrasena"/);
  assert.match(admin, /href="\/recuperar-contrasena\?area=admin"/);
});

test('password reset form does not insert a token into its initial page', async () => {
  const html = await ejs.renderFile(path.join(views, 'restablecer-contrasena.ejs'), {
    ...common, currentUser: null, done: false, token: '', error: null, loginPath: '/acceder',
  });
  assert.match(html, /name="token" value=""/);
  assert.match(html, /src="\/js\/password-reset\.js"/);
  assert.match(html, /type="submit" disabled/);
});

test('admin analytics view presents aggregate usage and PWA installation metrics', async () => {
  const html = await ejs.renderFile(path.join(views, 'admin', 'estadisticas.ejs'), {
    ...common,
    title: 'Estadísticas del sitio',
    totals: {
      visits: 42,
      installs: 3,
      searches: 18,
      contacts: 7,
      installPrompts: 10,
      installAccepted: 4,
      installDismissed: 2,
      pwaOpens: 5,
      whatsapp: 5,
      phone: 2,
    },
    pages: [{ label: 'Inicio', count: 25 }],
    countries: [],
    devices: [{ label: 'Móvil', count: 12 }],
    platforms: [],
    browsers: [],
    days: [{ date: '2026-12-17', label: '17', views: 10, installs: 1 }],
  });

  assert.match(html, /Cargas de página/);
  assert.match(html, /Instalaciones confirmadas/);
  assert.match(html, /Búsquedas realizadas/);
  assert.match(html, /Páginas más visitadas/);
  assert.match(html, /no guardan IP, identificadores de usuario, ubicación exacta ni el texto buscado/);
});

test('admin overview and pharmacy console render real operational data and permit gate', async () => {
  const overview = await ejs.renderFile(path.join(views, 'admin', 'index.ejs'), {
    ...common, title: 'Resumen · Administración', activeAdmin: 'overview',
    stats: { pending_accounts: 1, pending_documents: 1, active_pharmacies: 3, total_pharmacies: 12 },
    recentActions: [], missingCountryHeaders: 2, flash: null,
  });
  assert.match(overview, /Solicitudes pendientes/);
  assert.match(overview, /Cloudflare aún no envía el encabezado/);
  assert.doesNotMatch(overview, /Push Test|Atajos:/);

  const pharmacies = await ejs.renderFile(path.join(views, 'admin', 'farmacias.ejs'), {
    ...common, title: 'Farmacias · Administración', activeAdmin: 'pharmacies',
    farmacias: [{ id: 'ph1', name: 'Farmacia Uno', city: 'Bata', estado: 'pendiente', account_id: 7,
      account_status: 'pendiente', license_number: 'MS-1', license_doc: 'permit.pdf', license_review_status: 'pending' }],
    cities: [{ name: 'Bata' }], auditByPharmacy: {}, flash: null,
  });
  assert.match(pharmacies, /data-admin-city/);
  assert.match(pharmacies, /data-admin-drawer/);
  assert.match(pharmacies, /Marcar permiso verificado/);
  assert.match(pharmacies, /disabled title=&#34;Verifica el permiso sanitario antes de aprobar&#34;/);

  const settings = await ejs.renderFile(path.join(views, 'admin', 'configuracion.ejs'), {
    ...common, title: 'Configuración · Administración', activeAdmin: 'settings',
    pharmaciesForPushTest: [], pushTestToken: 'test-token', pushTestResult: null,
  });
  assert.match(settings, /Prueba de notificaciones push/);
  assert.match(settings, /Network → IP Geolocation/);
});

test('mobile navigation keeps search and pharmacies without the unfinished lists section', async () => {
  const html = await ejs.renderFile(path.join(views, 'partials', 'footer.ejs'), {
    ...common,
    active: 'buscar',
  });

  assert.equal((html.match(/class="tab /g) || []).length, 3);
  assert.match(html, />\s*Buscar<\/a>/);
  assert.match(html, />\s*Farmacias<\/a>/);
  assert.doesNotMatch(html, /Mis listas|href="\/mis-listas"/);
});

test('pharmacy registration creates the account first and collects the permit in the profile', async () => {
  const html = await ejs.renderFile(path.join(views, 'registro.ejs'), {
    ...common,
    title: 'Registro',
    active: 'cuenta',
    currentUser: null,
    cities: [{ name: 'Malabo' }],
    error: null,
    form: {},
  });

  for (const field of ['farmacia', 'city', 'nombre', 'email', 'password']) {
    assert.match(html, new RegExp(`name="${field}"[^>]*required`));
  }
  assert.match(html, /data-registration-step="1"/);
  assert.match(html, /data-registration-step="2"/);
  assert.doesNotMatch(html, /name="license_number"|name="documento"/);
  assert.match(html, /name="ph_phone" type="tel"/);
  assert.doesNotMatch(html, /name="ph_phone"[^>]*required/);
  assert.match(html, /<option value="Malabo"/);
  assert.doesNotMatch(html, /<option value="Otra"/);
  assert.doesNotMatch(html, /data-step|name="(owner_name|legal_representative|ph_whatsapp|address|servicios)"/);

  const profile = await ejs.renderFile(path.join(views, 'panel', 'perfil.ejs'), {
    ...common,
    title: 'Perfil', active: 'cuenta', currentUser: null,
    pharmacy: { name: 'Farmacia', city: 'Malabo', verified: 0 },
    accountUser: { email: 'test@example.com' }, accountPhoneFlash: null,
    cities: [{ name: 'Malabo' }], dias: [], flash: null, permitFlash: null,
  });
  assert.match(profile, /action="\/panel\/perfil\/permiso" enctype="multipart\/form-data"/);
  assert.match(profile, /name="documento" type="file" required/);
  assert.match(profile, /accept="[^\"]*\.pdf[^\"]*\.png[^\"]*\.jpg[^\"]*\.jpeg[^\"]*\.webp/);
  assert.match(profile, /Máximo 10 MB/);
  assert.match(profile, /data-permit-file-status/);
  assert.match(profile, /license-upload\.js/);
});

test('home keeps the onboarding location choice and highlights medicines and nearby pharmacies', async () => {
  const html = await ejs.renderFile(path.join(views, 'home.ejs'), {
    ...common,
    title: 'FarmaGuinea',
    active: 'home',
    currentUser: null,
    cities: [{ name: 'Malabo', lat: 3.75, lon: 8.78 }],
    location: { city: 'Malabo', source: 'ip', latitude: 3.75, longitude: 8.78 },
    nextPath: '/',
    maxSearchTerms: 3,
    pharmacies: [{
      id: 'p1',
      name: 'Farmacia Centro',
      street: 'Centro',
      distance_km: 2.3,
      estadoCalc: { status: 'open', label: 'Abierta' },
    }],
  });

  assert.equal((html.match(/data-slide/g) || []).length, 3);
  assert.match(html, /Hemos detectado que estás en Malabo/);
  assert.match(html, /aria-label="Ciudad estimada: Malabo\. Cambiar ciudad"/);
  assert.ok(html.indexOf('data-location-picker') < html.indexOf('</header>'));
  assert.match(html, /name="next" value="\/"/);
  assert.match(html, /Encuentra tus medicamentos cerca de ti/);
  assert.match(html, /data-search-input/);
  assert.match(html, /id="home-medicine-search" class="search" action="\/"/);
  assert.match(html, /href="\/\?q=paracetamol"/);
  assert.doesNotMatch(html, /href="\/medicamentos"/);
  assert.match(html, /data-use-location/);
  assert.match(html, /Farmacias cercanas/);
  assert.match(html, /Farmacia Centro/);
  assert.match(html, /pharmacy-list-status is-open/);
  assert.match(html, />Abierta<\/span>/);
  assert.doesNotMatch(html, /2\.3 km|Centro ·/);
  assert.match(html, /home-pharmacy-invite/);
  assert.match(html, /data-public-home-shell/);
  assert.match(html, /data-public-results/);
  assert.doesNotMatch(html, /home-stats|home-how|home-services/);
});

test('public pharmacy profile omits the map and QR share blocks', async () => {
  const html = await ejs.renderFile(path.join(views, 'farmacia.ejs'), {
    ...common,
    ph: { id: 'p1', name: 'Farmacia Uno', estado: 'activa', verified: 1 },
    estadoCalc: { status: 'unknown', onDuty: false, label: 'Horario no indicado', detail: '' },
    schedule: null, dias: [], hoyKey: 'mon', proximasGuardias: [], servicios: [],
    medicines: [], waLink: () => null,
  });
  assert.doesNotMatch(html, /Ubicación|map-frame|map-empty|qr-card|qrcodejs|Escanea el código/);
  assert.match(html, /data-share/);
});

test('onboarding requires a city when no location is detected', async () => {
  const html = await ejs.renderFile(path.join(views, 'home.ejs'), {
    ...common,
    title: 'FarmaGuinea',
    active: 'home',
    currentUser: null,
    cities: [{ name: 'Malabo' }, { name: 'Bata' }],
    location: null,
    nextPath: '/',
    maxSearchTerms: 3,
    pharmacies: [],
  });

  assert.match(html, /¿En qué ciudad buscas\?/);
  assert.match(html, /<option value="" disabled selected>Elige una ciudad<\/option>/);
  assert.match(html, /<option value="Bata"[^>]*>Bata<\/option>/);
  assert.match(html, /data-onb-location-form/);
  assert.match(html, /data-onb-use-location/);
});

test('demo pharmacy profile does not expose its medicine list without a subscription', async () => {
  const html = await ejs.renderFile(path.join(views, 'farmacia.ejs'), {
    ...common,
    ph: { id: 'demo', name: 'Farmacia de prueba', city: 'Bata', estado: 'demo', verified: 0 },
    estadoCalc: { status: 'unknown', onDuty: false, label: 'Horario no indicado', detail: '' },
    schedule: null,
    dias: [],
    hoyKey: 'mon',
    proximasGuardias: [],
    servicios: [{ nombre: 'Toma de tensión', disponible: 'si' }],
    medicines: [{ medicine_id: 'm1', nombre_comercial: 'Paracetamol', is_available: 1, precio_xaf: 50, unidad_precio: 'tira', is_demo: 1 }],
  });

  assert.match(html, /Farmacia de prueba/);
  assert.match(html, /horarios, precios, servicios y existencias son ejemplos/);
  assert.match(html, /no muestra su lista de art/);
  assert.doesNotMatch(html, /Paracetamol|50 XAF \/ tira/);
  assert.doesNotMatch(html, /data-pharmacy-follow/);
});

test('service listings exclude simulated offers and show one empty state', async () => {
  const service = { id: 's1', nombre: 'Toma de tensión' };
  const demo = { medicine_id:'s1', farmacia_id:'p1', name:'Farmacia de prueba', pharmacy_estado:'demo', is_available:1 };
  const pharmacies = require('../src/pharmacyResults')([demo],[service],[],()=>null);
  const html = await ejs.renderFile(path.join(views, 'servicios.ejs'), {
    ...common, pharmacies, q:service.nombre, location:null, cities:[], nextPath:'/servicios',
  });
  assert.doesNotMatch(html, /Farmacia de prueba|Servicio simulado|<article/);
  assert.match(html, /Ninguna farmacia ha publicado disponibilidad/);
});

test('pharmacy profile hides medicines until browser follow is active', async () => {
  const html = await ejs.renderFile(path.join(views, 'farmacia.ejs'), {
    ...common,
    waLink: () => 'https://wa.me/240555123456',
    ph: {
      id: 'p1',
      name: 'Farmacia Uno',
      verified: 0,
      license_number: null,
      city: 'Malabo',
      phone: '+240555123456',
      whatsapp: null,
      description: null,
      address: null,
      street: null,
      reference_point: null,
      latitude: null,
      longitude: null,
      is_24h: 0,
    },
    estadoCalc: { status: 'closed', onDuty: false, label: 'Cerrada · horario simulado', detail: 'Abre hoy a las 16:00', simulated: true },
    schedule: {},
    dias: [],
    hoyKey: 'mon',
    proximasGuardias: [],
    servicios: [],
    medicines: [
      { medicine_id: 'm1', nombre_comercial: 'Paracetamol', concentracion: '500 mg', is_available: 1, precio_xaf: 1200, is_demo: 0 },
      { medicine_id: 'm2', nombre_comercial: 'Ibuprofeno', concentracion: '400 mg', is_available: 0, precio_xaf: 900, is_demo: 0 },
    ],
  });

  assert.match(html, /Activar avisos/);
  assert.match(html, /Pulsa «Activar avisos» y permite las notificaciones/);
  assert.match(html, /aria-describedby="follow-status"/);
  assert.ok(html.indexOf('/r/p1/telefono') < html.indexOf('data-pharmacy-follow'));
  assert.ok(html.indexOf('/r/p1/whatsapp') < html.indexOf('data-pharmacy-follow'));
  assert.match(html, /Cerrada · horario simulado/);
  assert.match(html, /Abre hoy a las 16:00/);
  assert.match(html, /Medicamentos y productos/);
  assert.match(html, /data-pharmacy-inventory/);
  assert.match(html, /Activa los avisos de esta farmacia para consultar sus medicamentos y productos/);
  assert.doesNotMatch(html, /Paracetamol|Ibuprofeno|1200 XAF|No disponible/);
});
