'use strict';

// ============================================================
//  FarmaGuinea · servidor Node.js (Express) para cPanel/FastComet
//  Entrada de la aplicación (Application startup file en cPanel).
// ============================================================

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const crypto = require('crypto');
const configuredSessionSecret = process.env.SESSION_SECRET || '';
if (process.env.NODE_ENV === 'production' && Buffer.byteLength(configuredSessionSecret, 'utf8') < 32) {
  throw new Error('SESSION_SECRET debe estar configurado en producción con al menos 32 bytes aleatorios.');
}
const sessionSecret = configuredSessionSecret || crypto.randomBytes(48).toString('hex');
const express = require('express');
const session = require('express-session');
const MySQLStore = require('express-mysql-session')(session);
const multer = require('multer');
const { pool, query, parseJSON } = require('./src/db');
const oh = require('./src/openingHours');
const search = require('./src/search');
const analytics = require('./src/analytics');
const audience = require('./src/audience');
const locations = require('./src/location');
const resolvePharmacyLocation = require('./src/pharmacy-location');
const pharmacyCoordinates = require('./src/pharmacy-coordinates');
const neighborhood = require('./src/pharmacy-neighborhood');
const pharmacyDirectory = require('./src/pharmacy-directory');
const { sortAvailability } = require('./src/availability');
const push = require('./src/push');
const auth = require('./src/auth');
const mail = require('./src/mail');
const { scanAndResolveMedicine, BarcodeError } = require('./src/barcodeScannerService');
const { saveBatch, InventoryError } = require('./src/inventory');
const { PRODUCT_CATEGORIES, saveProduct } = require('./src/pharmacy-products');
const passwordRecovery = require('./src/password-recovery');
const allowAdminPasswordAttempt = passwordRecovery.createRequestLimiter({ maxPerIp: 20, maxPerEmail: 5 });
const allowAdminMfaAttempt = passwordRecovery.createRequestLimiter({ maxPerIp: 20, maxPerEmail: 5 });
const { createPharmacyBadgePdf } = require('./src/pharmacy-badge-pdf');
const medicineAliases = require('./src/medicine-alias-suggestions');

const app = express();
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
// El service worker se sirve desde una ruta que NO existe como archivo estático
// (así LiteSpeed no lo intercepta y lo gestiona Express), sin caché ni
// compresión de Cloudflare (no-transform), o Chrome falla al registrarlo.
// Se sirve el SW desde una ruta de Express (no como archivo estático) para que
// LiteSpeed no lo intercepte, con MIME de JavaScript y sin caché. Los
// navegadores reales aceptan el SW aunque LiteSpeed lo comprima; el navegador
// integrado de Claude no registra service workers, así que la PWA (offline e
// instalación) se verifica en Chrome o en el móvil.
let SW_CODE = '';
try { SW_CODE = require('fs').readFileSync(path.join(__dirname, 'public', 'sw.js'), 'utf8'); } catch (e) {}
app.get('/service-worker.js', (req, res) => {
  res.set('Content-Type', 'application/javascript; charset=utf-8');
  res.set('Cache-Control', 'no-store');
  res.set('Service-Worker-Allowed', '/');
  res.send(SW_CODE);
});

app.get('/js/catalog-search.js', (req, res) => {
  res.sendFile(path.join(__dirname, 'src', 'search.js'));
});

app.use('/vendor/html5-qrcode', express.static(path.join(__dirname, 'node_modules', 'html5-qrcode')));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

// Cabeceras de seguridad básicas
app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('X-Frame-Options', 'SAMEORIGIN');
  res.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// ---------- Versionado de estáticos (rompe la caché de Cloudflare/LiteSpeed) ----------
const fs = require('fs');
function assetV(rel) {
  try { return String(Math.floor(fs.statSync(path.join(__dirname, 'public', rel)).mtimeMs)); }
  catch { return String(Date.now()); }
}
app.locals.cssV = assetV('css/styles.css');
app.locals.jsV = assetV('js/app.js');
app.locals.searchV = assetV('js/offline-page.js');
app.locals.inventoryV = assetV('js/inventory.js');
app.locals.pharmacyTourV = assetV('js/pharmacy-tour.js');
app.locals.adminCssV = assetV('css/admin-panel.css');
app.locals.adminJsV = assetV('js/admin-console.js');

// ---------- Subida de documentos (autorización sanitaria) ----------
const UPLOAD_DIR = path.join(__dirname, 'uploads');
try { fs.mkdirSync(UPLOAD_DIR, { recursive: true }); } catch (e) {}
// Permiso sanitario: PDF o imagen. El contenido se valida después de la subida.
const LICENSE_DOCUMENT_MIME = Object.freeze({
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
});
const LICENSE_DOCUMENT_MAX_BYTES = 10 * 1024 * 1024;
const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOAD_DIR),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase();
      cb(null, 'lic_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10) + ext);
    },
  }),
  limits: { fileSize: LICENSE_DOCUMENT_MAX_BYTES, files: 1 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const ok = LICENSE_DOCUMENT_MIME[ext] === String(file.mimetype || '').toLowerCase();
    if (!ok) return cb(new Error('TIPO'));
    cb(null, true);
  },
});

// Envoltorio que captura los errores de multer y los convierte en mensaje amable.
function uploadDoc(req, res, next) {
  upload.single('documento')(req, res, (err) => {
    if (err) {
      req.uploadError = err.code === 'LIMIT_FILE_SIZE'
        ? 'El archivo supera el máximo de 10 MB.'
        : 'Adjunta el permiso en PDF, PNG, JPG o WEBP.';
    }
    next();
  });
}

// Comprueba la firma binaria para evitar aceptar archivos solo por extensión o MIME.
function esDocumentoAutorizacionValido(filePath, mimeType) {
  try {
    const fd = fs.openSync(filePath, 'r');
    try {
      const buf = Buffer.alloc(12);
      const bytesRead = fs.readSync(fd, buf, 0, buf.length, 0);
      const data = buf.subarray(0, bytesRead);
      const mime = String(mimeType || '').toLowerCase();
      if (mime === 'application/pdf') return data.subarray(0, 5).toString('latin1') === '%PDF-';
      if (mime === 'image/png') return data.length >= 8 && data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
      if (mime === 'image/jpeg') return data.length >= 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff;
      if (mime === 'image/webp') return data.length >= 12 && data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP';
      return false;
    } finally { fs.closeSync(fd); }
  } catch (e) { return false; }
}

// Límite básico de intentos de acceso (anti fuerza bruta), por IP.
const _loginHits = new Map();
function demasiadosIntentos(req) {
  const ip = req.ip || 'x';
  const now = Date.now();
  const rec = _loginHits.get(ip) || { count: 0, first: now };
  if (now - rec.first > 15 * 60 * 1000) { rec.count = 0; rec.first = now; }
  rec.count += 1;
  _loginHits.set(ip, rec);
  if (_loginHits.size > 5000) _loginHits.clear();
  return rec.count > 20;
}

// ---------- Sesiones (store en MySQL) y usuario actual ----------
app.set('trust proxy', 1); // detrás de Cloudflare/LiteSpeed, para cookies "secure"
const sessionStore = new MySQLStore({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  createDatabaseTable: true,
  ...(process.env.DB_SOCKET ? { socketPath: process.env.DB_SOCKET } : {}),
});
app.use(session({
  name: 'fg_sid',
  secret: sessionSecret,
  store: sessionStore,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.SESSION_INSECURE === '1' ? false : true,
    maxAge: 1000 * 60 * 60 * 24 * 30, // 30 días
  },
}));
app.use(auth.loadCurrentUser());
app.use((req, res, next) => {
  if (req.currentUser && req.currentUser.rol === 'admin') {
    if (!req.session.adminCsrfToken) req.session.adminCsrfToken = crypto.randomBytes(32).toString('hex');
    res.locals.adminCsrfToken = req.session.adminCsrfToken;
  }
  next();
});

function safeTokenEqual(expected, submitted) {
  if (typeof expected !== 'string' || typeof submitted !== 'string' || expected.length !== submitted.length) return false;
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(submitted));
}
function renderAdminLogin(req, res, status, error) {
  const token = crypto.randomBytes(32).toString('hex');
  req.session.adminLoginToken = token;
  return res.status(status).render('admin/login', { title: 'Acceso administración · FarmaGuinea', error, loginToken: token });
}
function requireAdminCsrf(req, res, next) {
  if (!(req.currentUser && req.currentUser.rol === 'admin') || !safeTokenEqual(req.session.adminCsrfToken, req.body && req.body._csrf)) {
    return res.status(403).send('La sesión ha caducado o la solicitud no es válida. Recarga la página e inténtalo de nuevo.');
  }
  next();
}

const cityCookieOptions = {
  path: '/',
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.SESSION_INSECURE !== '1',
};
app.use((req, res, next) => {
  const sessionCity = req.session && req.session.selectedCity;
  if (req.path !== '/ubicacion' && sessionCity && locations.cityFromCookie(req.get('cookie')) !== sessionCity) {
    res.cookie(locations.CITY_COOKIE_NAME, sessionCity, {
      ...cityCookieOptions,
      maxAge: 365 * 24 * 60 * 60 * 1000,
    });
  }
  next();
});

// ---------- Ayudas de acceso a datos ----------
const JSON_COLS = {
  medications: ['principio_activo', 'sinonimos'],
  pharmacies: ['weekly_schedule', 'demo_weekly_schedule', 'duty_shifts'],
  services_catalog: ['sinonimos'],
  symptoms: ['sinonimos', 'principios', 'formas'],
  ailments: ['sinonimos', 'sintomas_frecuentes', 'servicios_relacionados', 'medicamentos_alivio', 'medicamentos_tratamiento'],
  medicine_lists: ['medicines'],
};

function hydrate(table, rows) {
  const cols = JSON_COLS[table] || [];
  for (const row of rows) {
    for (const c of cols) if (c in row) row[c] = parseJSON(row[c], Array.isArray(row[c]) ? [] : null);
  }
  return table === 'pharmacies' ? rows.map(resolvePharmacyLocation) : rows;
}

async function getMedications() {
  return hydrate('medications', await query(
    `SELECT m.*, EXISTS(SELECT 1 FROM pharmacy_products p WHERE p.catalog_id = m.id) AS is_product
     FROM medications m WHERE m.activo = 1 AND ${publicMedicationWhere('m')} ORDER BY m.nombre_comercial`
  ));
}
async function getSymptoms() {
  return hydrate('symptoms', await query('SELECT * FROM symptoms WHERE activo = 1 ORDER BY orden'));
}
async function getServices() {
  return hydrate('services_catalog', await query('SELECT * FROM services_catalog WHERE activo = 1 ORDER BY orden'));
}
const SEARCH_DATA_TTL_MS = 30_000;
let searchDataCache = { expiresAt: 0, value: null, pending: null };
async function getPublicSearchData() {
  if (searchDataCache.value && Date.now() < searchDataCache.expiresAt) return searchDataCache.value;
  if (searchDataCache.pending) return searchDataCache.pending;
  searchDataCache.pending = (async () => {
    const [medications, symptoms, services, labRows] = await Promise.all([
      getMedications(), getSymptoms(), getServices(),
      query(
        `SELECT b.medication_id, b.pharmacy_laboratory FROM pharmacy_manual_medicine_batches b
         JOIN pharmacies p ON p.id=b.pharmacy_id
         WHERE b.pharmacy_laboratory IS NOT NULL AND b.pharmacy_laboratory <> '' AND b.stock_quantity > 0
           AND b.expiry_date >= UTC_DATE() AND ${publicPharmacyWhere('p')} AND p.estado <> 'demo'
         UNION ALL
         SELECT l.medication_id, b.pharmacy_laboratory FROM pharmacy_inventory_batches b
         JOIN global_medicine_catalog_links l ON l.global_medicine_id=b.medicine_id
         JOIN pharmacies p ON p.id=b.pharmacy_id
         WHERE b.pharmacy_laboratory IS NOT NULL AND b.pharmacy_laboratory <> '' AND b.stock_quantity > 0
           AND b.expiry_date >= UTC_DATE() AND b.sync_status='SYNCED' AND ${publicPharmacyWhere('p')} AND p.estado <> 'demo'`
      ),
    ]);
    const labsByMedicine = new Map();
    for (const row of labRows) {
      const key = String(row.medication_id);
      const labs = labsByMedicine.get(key) || [];
      if (!labs.some((lab) => search.normalize(lab) === search.normalize(row.pharmacy_laboratory))) labs.push(row.pharmacy_laboratory);
      labsByMedicine.set(key, labs);
    }
    const searchMedications = medications.map((medicine) => ({
      ...medicine,
      laboratorio: (labsByMedicine.get(String(medicine.id)) || []).join(' · '),
    }));
    const value = { medications, symptoms, services, searchMedications };
    searchDataCache = { expiresAt: Date.now() + SEARCH_DATA_TTL_MS, value, pending: null };
    return value;
  })().catch((error) => {
    searchDataCache = { expiresAt: 0, value: null, pending: null };
    throw error;
  });
  return searchDataCache.pending;
}
const PUBLIC_PHARMACY_COLUMNS = [
  'id', 'name', 'tipo_establecimiento', 'owner_name', 'address', 'street', 'city',
  'reference_point', 'weekly_schedule', 'demo_weekly_schedule', 'duty_shifts', 'demo_on_duty', 'phone', 'whatsapp', 'email',
  'license_number', 'estado', 'latitude', 'longitude', 'is_24h',
  'verified', 'description', 'created_date', 'updated_date',
].join(', ');
const PUBLIC_PHARMACY_STATES = "'activa', 'aprobada', 'verificada', 'listada', 'demo'";
function publicPharmacyWhere(alias = 'p') {
  return `${alias}.estado IN (${PUBLIC_PHARMACY_STATES})
    AND (
      NOT EXISTS (SELECT 1 FROM pharmacy_users pu WHERE pu.pharmacy_id = ${alias}.id AND pu.rol = 'farmacia')
      OR EXISTS (SELECT 1 FROM pharmacy_users pu WHERE pu.pharmacy_id = ${alias}.id AND pu.rol = 'farmacia' AND pu.estado = 'activa')
    )`;
}
function publicMedicationWhere(alias = 'm') {
  return `(NOT EXISTS (SELECT 1 FROM pharmacy_products hidden_product WHERE hidden_product.catalog_id = ${alias}.id)
    OR EXISTS (
      SELECT 1 FROM pharmacy_products visible_product
      JOIN pharmacies p ON p.id = visible_product.pharmacy_id
      WHERE visible_product.catalog_id = ${alias}.id AND ${publicPharmacyWhere('p')}
    ))`;
}

async function getPharmacies(city) {
  const sql = city
    ? `SELECT ${PUBLIC_PHARMACY_COLUMNS} FROM pharmacies p WHERE ${publicPharmacyWhere('p')} AND p.city = ? ORDER BY p.name`
    : `SELECT ${PUBLIC_PHARMACY_COLUMNS} FROM pharmacies p WHERE ${publicPharmacyWhere('p')} ORDER BY p.name`;
  return hydrate('pharmacies', await query(sql, city ? [city] : []));
}
async function getCities() {
  return query('SELECT * FROM cities ORDER BY orden');
}
function getLocation(req, cities) {
  const sessionCity = req.session && req.session.selectedCity;
  const city = cities.some((item) => item.name === sessionCity)
    ? sessionCity
    : locations.cityFromCookie(req.get('cookie'));
  return locations.resolveLocation({
    selectedCity: city,
    country: req.get('CF-IPCountry'),
    city: req.get('CF-IPCity'),
  }, cities);
}

const CATEGORIAS = {
  analgesico_fiebre: 'Dolor y fiebre',
  antibiotico: 'Antibióticos',
  antipaludico: 'Antipalúdicos',
  diabetes: 'Diabetes',
  hipertension: 'Hipertensión',
  otros: 'Otros',
};

function waLink(number) {
  const digits = String(number || '').replace(/\D/g, '');
  return digits ? `https://wa.me/${digits}` : null;
}
function safeReturnPath(value) {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') ||
      value.includes('\\') || /[\r\n]/.test(value)) return '/';
  return value;
}

// Registra un evento de farmacia (visita/clic) sin bloquear la respuesta.
function logEvent(farmaciaId, tipo) {
  if (!farmaciaId) return;
  query('INSERT INTO pharmacy_events (farmacia_id, tipo) VALUES (?, ?)', [farmaciaId, tipo]).catch(() => {});
}

function incrementAnalytics(eventName, dimension = '') {
  return query(
    `INSERT INTO analytics_daily (event_date, event_name, dimension, event_count)
     VALUES (UTC_DATE(), ?, ?, 1)
     ON DUPLICATE KEY UPDATE event_count = event_count + 1`,
    [eventName, dimension]
  );
}

function recordAdminAction(req, pharmacyId, action, fromStatus, toStatus, note = '') {
  return query(
    `INSERT INTO admin_action_log
       (admin_user_id, pharmacy_id, action, from_status, to_status, note)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [Number(req.currentUser.id), pharmacyId || null, action, fromStatus || null, toStatus || null,
      String(note || '').trim().slice(0, 500) || null]
  );
}

function analyticsOptedOut(req) {
  const doNotTrack = String(req.get('DNT') || '').toLowerCase();
  return doNotTrack === '1' || doNotTrack === 'yes' || req.get('Sec-GPC') === '1';
}

app.use((req, res, next) => {
  if (
    req.method !== 'GET' ||
    analyticsOptedOut(req)
  ) return next();
  const page = analytics.publicPageKey(req.path);
  if (!page) return next();
  res.on('finish', () => {
    if (res.statusCode < 400) {
      incrementAnalytics('page_view', page).catch((error) => {
        console.error('[analytics] No se pudo registrar una visita agregada:', error.message);
      });
      // Cloudflare suministra el país; se guarda solo el código agregado, nunca la IP.
      const country = analytics.countryCode(req.get('cf-ipcountry'));
      if (country) {
        incrementAnalytics('page_view_country', country).catch((error) => {
          console.error('[analytics] No se pudo registrar el país agregado:', error.message);
        });
      } else {
        incrementAnalytics('page_view_country_header_missing').catch((error) => {
          console.error('[analytics] No se pudo registrar el estado del encabezado de país:', error.message);
        });
      }
      const userAgent = req.get('user-agent') || '';
      const device = analytics.deviceCategory(userAgent, req.get('sec-ch-ua-mobile'), req.get('sec-ch-ua-platform'));
      const platform = analytics.platformName(req.get('sec-ch-ua-platform'), userAgent);
      const browser = analytics.browserName(userAgent);
      incrementAnalytics('page_view_device', device).catch((error) => {
        console.error('[analytics] No se pudo registrar el dispositivo agregado:', error.message);
      });
      incrementAnalytics('page_view_platform', platform).catch((error) => {
        console.error('[analytics] No se pudo registrar la plataforma agregada:', error.message);
      });
      incrementAnalytics('page_view_browser', browser).catch((error) => {
        console.error('[analytics] No se pudo registrar el navegador agregado:', error.message);
      });
    }
  });
  next();
});

// Los contadores de audiencia solo aceptan categorías cerradas y no guardan identificadores.
app.post('/api/audience',async (req,res,next)=>{
  if (analyticsOptedOut(req) || audience.ignored(req)) return res.sendStatus(204);
  if (!req.is('application/json') || req.get('sec-fetch-site')==='cross-site') return res.sendStatus(403);
  try {
    if (req.get('origin') && new URL(req.get('origin')).host!==req.get('host')) return res.sendStatus(403);
  } catch { return res.sendStatus(403); }
  try {
    const rows=audience.counters(req.body,req,req.body?.action==='start'?await getCities():[]);
    if (!rows.length) return res.sendStatus(400);
    const values=rows.map(()=>'(UTC_DATE(),?,?,1)').join(',');
    await query(`INSERT INTO analytics_daily(event_date,event_name,dimension,event_count)
      VALUES ${values} ON DUPLICATE KEY UPDATE event_count=event_count+1`,rows.flat());
    res.sendStatus(204);
  } catch(error) { next(error); }
});

app.post('/api/analytics', async (req, res, next) => {
  const eventName = analytics.clientEvent(req.body && req.body.event);
  if (!eventName) return res.status(400).json({ error: 'Evento no válido.' });

  const origin = req.get('origin');
  if (origin) {
    let originUrl;
    try { originUrl = new URL(origin); } catch (error) {
      return res.status(403).json({ error: 'Origen no válido.' });
    }
    if (originUrl.host !== req.get('host')) {
      return res.status(403).json({ error: 'Origen no permitido.' });
    }
  }
  if (analyticsOptedOut(req)) return res.sendStatus(204);

  try {
    await incrementAnalytics(eventName);
    res.sendStatus(204);
  } catch (error) { next(error); }
});

// ---------- Rutas web ----------
app.get('/ubicacion', async (req, res, next) => {
  try {
    if (req.query.auto === '1') {
      delete req.session.selectedCity;
      res.clearCookie(locations.CITY_COOKIE_NAME, cityCookieOptions);
    } else {
      const selectedCity = typeof req.query.city === 'string' ? req.query.city.trim() : '';
      const cities = await getCities();
      const match = locations.findCity(selectedCity, cities);
      if (!match) {
        return res.status(400).render('error', {
          title: 'Ciudad no disponible',
          message: 'Selecciona una de las ciudades disponibles.',
        });
      }
      req.session.selectedCity = match.name;
      res.cookie(locations.CITY_COOKIE_NAME, match.name, {
        ...cityCookieOptions,
        maxAge: 365 * 24 * 60 * 60 * 1000,
      });
    }
    res.redirect(safeReturnPath(req.query.next));
  } catch (e) { next(e); }
});

app.get('/', async (req, res, next) => {
  try {
    const cities = await getCities();
    const location = getLocation(req, cities);
    const pharmacies = location
      ? (await getPharmacies(location.city))
        .map((pharmacy) => ({ ...pharmacy, estadoCalc: oh.pharmacyStatus(pharmacy) }))
        .slice(0, 3)
      : [];
    res.render('home', {
      title: 'FarmaGuinea · Encuentra tus medicamentos en Guinea Ecuatorial',
      cities,
      pharmacies,
      maxSearchTerms: search.MAX_SEARCH_TERMS,
      location,
      nextPath: req.originalUrl,
    });
  } catch (e) { next(e); }
});

app.get('/medicamentos', async (req, res, next) => {
  try {
    const queryTerms = (Array.isArray(req.query.q) ? req.query.q : [req.query.q])
      .filter((term) => typeof term === 'string')
      .map((term) => term.trim())
      .filter(Boolean);
    if (queryTerms.length > search.MAX_SEARCH_TERMS) {
      return res.status(400).render('error', {
        title: 'Búsqueda demasiado larga',
        message: `Puedes buscar hasta ${search.MAX_SEARCH_TERMS} artículos a la vez.`,
      });
    }
    const q = queryTerms.length === 1 ? queryTerms[0] : '';
    const sintoma = (req.query.sintoma || '').trim();
    const categoria = (req.query.categoria || '').trim();
    // El catálogo completo ya no es una sección pública independiente. El acceso
    // empieza en la búsqueda de Inicio; las consultas filtradas conservan esta ruta.
    if (!queryTerms.length && !sintoma && !categoria) return res.redirect(302, '/');
    const [searchData, cities] = await Promise.all([getPublicSearchData(), getCities()]);
    if (queryTerms.length === 1 && searchData.services.some(s => search.matchesService(s,queryTerms[0])) &&
        !search.searchMedications(searchData.searchMedications,queryTerms[0]).length) {
      return res.redirect('/servicios?q=' + encodeURIComponent(queryTerms[0]));
    }
    const meds = searchData.medications;
    const searchableMeds = searchData.searchMedications;
    const location = getLocation(req, cities);
    let resultados = [];
    let contexto = null;
    const resultGroups = [];

    if (sintoma) {
      const syms = searchData.symptoms;
      const s = search.matchSymptom(syms, sintoma);
      if (s) {
        resultados = search.medicationsForPrincipios(meds, s.principios);
        contexto = { tipo: 'sintoma', sintoma: s };
      }
    } else if (queryTerms.length) {
      let symptoms = null;
      for (const term of queryTerms) {
        if (search.normalize(term).length < 2) { resultGroups.push([]); continue; }
        let matches = search.searchMedications(searchableMeds, term);
        if (!matches.length) {
          if (!symptoms) symptoms = await getSymptoms();
          const matchedSymptom = search.matchSymptom(symptoms, term);
          if (matchedSymptom) matches = search.medicationsForPrincipios(meds, matchedSymptom.principios);
        }
        resultGroups.push(matches);
      }
      resultados = search.combineMedicationResults(resultGroups);
      contexto = { tipo: 'texto', q: queryTerms.map((term) => `“${term}”`).join(' + ') };
    } else if (categoria) {
      resultados = meds.filter((m) => m.categoria === categoria);
      contexto = { tipo: 'categoria', categoria };
    } else {
      resultados = meds;
    }

    let stockRows = [];
    if (resultados.length) {
      const ids = resultados.map((med) => med.id);
      const placeholders = ids.map(() => '?').join(', ');
      const inventoryRows = hydrate('pharmacies', await query(
        `SELECT ps.medicine_id, ps.is_available,
                ps.is_demo, ps.precio_xaf, ps.unidad_precio, p.id AS farmacia_id, p.name, p.city, p.street, p.estado AS pharmacy_estado,
                COALESCE(ml.laboratories, '') AS laboratories,
                p.weekly_schedule, p.demo_weekly_schedule, p.duty_shifts, p.demo_on_duty, p.is_24h,
                p.latitude,
                p.longitude
         FROM pharmacy_public_inventory ps
         JOIN pharmacies p ON p.id = ps.farmacia_id
         LEFT JOIN (
           SELECT pharmacy_id, medication_id, GROUP_CONCAT(DISTINCT pharmacy_laboratory SEPARATOR '||') AS laboratories
           FROM (
             SELECT pharmacy_id, medication_id, pharmacy_laboratory FROM pharmacy_manual_medicine_batches
             UNION ALL
             SELECT b.pharmacy_id, l.medication_id, b.pharmacy_laboratory FROM pharmacy_inventory_batches b
             JOIN global_medicine_catalog_links l ON l.global_medicine_id=b.medicine_id
           ) lab_rows JOIN pharmacies lab_pharmacy ON lab_pharmacy.id=lab_rows.pharmacy_id
           WHERE pharmacy_laboratory IS NOT NULL AND pharmacy_laboratory <> '' AND ${publicPharmacyWhere('lab_pharmacy')}
           GROUP BY pharmacy_id, medication_id
         ) ml ON ml.pharmacy_id=p.id AND ml.medication_id=ps.medicine_id
         WHERE ps.is_available = 1 AND COALESCE(ps.is_demo,0) = 0 AND p.estado <> 'demo'
           AND (? IS NULL OR p.city = ?) AND ps.medicine_id IN (${placeholders}) AND ${publicPharmacyWhere('p')}`,
        [location?.city || null, location?.city || null, ...ids]
      ));
      stockRows = sortAvailability(inventoryRows, location);
    }
    const noSearchResults = queryTerms.length > 0 && resultados.length === 0;
    if (noSearchResults) {
      res.on('finish', () => {
        if (res.statusCode >= 400 || analyticsOptedOut(req)) return;
        incrementAnalytics('search_no_results').catch(() => {});
      });
    }
    const pharmacyResults = require('./src/pharmacyResults')(stockRows, resultados, resultGroups, oh.pharmacyStatus);
    res.render('medicamentos', {
      title: 'Farmacias con disponibilidad · FarmaGuinea',
      q, sintoma, categoria, contexto, resultados,
      location, cities, nextPath: req.originalUrl, queryTerms, pharmacyResults,
      categorias: CATEGORIAS,
    });
  } catch (e) { next(e); }
});

app.get('/medicamentos/:id', async (req, res, next) => {
  try {
    const rows = hydrate('medications', await query(
      `SELECT m.*, EXISTS(SELECT 1 FROM pharmacy_products p WHERE p.catalog_id = m.id) AS is_product
       FROM medications m WHERE m.id = ? AND m.activo = 1 AND ${publicMedicationWhere('m')}`,
      [req.params.id]
    ));
    if (!rows.length) return res.status(404).render('404', { title: 'No encontrado' });
    const med = rows[0];
    const cities = await getCities();
    const location = getLocation(req, cities);
    // Farmacias que han publicado disponibilidad para este medicamento.
    const stock = sortAvailability((await query(
      `SELECT ps.id, ps.is_demo, ps.precio_xaf, ps.unidad_precio, ps.is_available,
              p.id AS farmacia_id, p.name, p.city, p.phone, p.whatsapp,
              p.street, p.latitude, p.longitude
       FROM pharmacy_public_inventory ps JOIN pharmacies p ON p.id = ps.farmacia_id
      WHERE ps.medicine_id = ? AND ${publicPharmacyWhere('p')}
      `,
      [req.params.id]
    )).map(resolvePharmacyLocation), location);
    res.render('medicamento', {
      title: `${med.nombre_comercial} · FarmaGuinea`,
      med, stock,
      categorias: CATEGORIAS, waLink,
    });
  } catch (e) { next(e); }
});

app.get('/farmacias', async (req, res, next) => {
  try {
    const cities = await getCities();
    const location = getLocation(req, cities);
    const requestedCity = typeof req.query.city === 'string' ? req.query.city.trim() : '';
    const city = pharmacyDirectory.resolveDirectoryCity(location, requestedCity, cities);
    const guardia = req.query.guardia === '1';
    const cityPharmacies = city ? await getPharmacies(city) : [];
    const cityCenter = cities.find((item) => item.name === city);
    const distanceOrigin = location || (cityCenter ? {
      latitude: cityCenter.lat,
      longitude: cityCenter.lon,
    } : null);
    const pharmacies = pharmacyDirectory.sortByProximity(cityPharmacies
      .map((p) => ({ ...p, estadoCalc: oh.pharmacyStatus(p) }))
      .filter((p) => !guardia || p.estadoCalc.onDuty), distanceOrigin);
    const directory = pharmacyDirectory.filterByNeighborhood(
      pharmacies,
      typeof req.query.barrio === 'string' ? req.query.barrio : ''
    );
    res.render('farmacias', {
      title: city
        ? `${guardia ? 'Farmacias de guardia en' : 'Farmacias en'} ${city} · FarmaGuinea`
        : 'Farmacias · FarmaGuinea',
      city,
      cities,
      pharmacies: directory.pharmacies,
      neighborhoods: directory.neighborhoods,
      selectedNeighborhood: directory.selectedNeighborhood,
      guardia,
      location,
      nextPath: req.originalUrl,
    });
  } catch (e) { next(e); }
});

app.get('/farmacias/:id', async (req, res, next) => {
  try {
    const rows = hydrate('pharmacies', await query(
      `SELECT ${PUBLIC_PHARMACY_COLUMNS} FROM pharmacies p WHERE p.id = ? AND ${publicPharmacyWhere('p')}`,
      [req.params.id]
    ));
    if (!rows.length) return res.status(404).render('404', { title: 'No encontrada' });
    const ph = rows[0];
    logEvent(ph.id, 'view');
    if (req.query.badge === '1' && !analyticsOptedOut(req)) {
      req.session.badgeReferral = { pharmacyId: String(ph.id), scannedAt: Date.now() };
      incrementAnalytics('badge_scan', String(ph.id)).catch((error) => {
        console.error('[analytics] No se pudo registrar un escaneo de distintivo:', error.message);
      });
    }
    const servicios = await query(
      `SELECT ps.*, sc.nombre, sc.icono, sc.categoria
       FROM pharmacy_services ps JOIN services_catalog sc ON sc.id = ps.servicio_id
       WHERE ps.farmacia_id = ?`,
      [ph.id]
    );
    res.render('farmacia', {
      title: `${ph.name} · FarmaGuinea`,
      ph,
      estadoCalc: oh.pharmacyStatus(ph),
      horario: oh.formatWeekly(oh.resolveSchedule(ph)),
      schedule: oh.resolveSchedule(ph),
      dias: oh.DAYS,
      hoyKey: oh.nowParts().dayKey,
      proximasGuardias: ph.demo_weekly_schedule ? [] : oh.upcomingDutyShifts(ph),
      servicios,
      waLink,
    });
  } catch (e) { next(e); }
});

async function availableServices(city = null) {
  return hydrate('pharmacies', await query(
    `SELECT ps.servicio_id, ps.precio_xaf, ps.horario, p.id AS farmacia_id, p.name, p.city,
            p.street, p.latitude, p.longitude, p.weekly_schedule, p.duty_shifts, p.is_24h
     FROM pharmacy_services ps JOIN pharmacies p ON p.id = ps.farmacia_id
     JOIN services_catalog sc ON sc.id = ps.servicio_id AND sc.activo = 1
     WHERE ps.disponible = 'si' AND p.estado <> 'demo' AND ${publicPharmacyWhere('p')}
       AND (? IS NULL OR p.city = ?) ORDER BY p.name, sc.orden`, [city,city]
  ));
}

app.get('/servicios', async (req, res, next) => {
  try {
    const cities = await getCities();
    const location = getLocation(req,cities);
    const id = String(req.query.id || '');
    const q = String(req.query.q || '').trim().slice(0,150);
    const [catalog, rows] = await Promise.all([getServices(), availableServices(location?.city)]);
    const services = catalog.filter(s => id ? String(s.id) === id : !q || search.matchesService(s,q));
    const available = sortAvailability(rows, location).map(row => ({
      ...row, medicine_id:row.servicio_id, is_available:1
    }));
    const pharmacies = require('./src/pharmacyResults')(available,services,[],oh.pharmacyStatus);
    res.render('servicios', { title:'Farmacias con servicios · FarmaGuinea', pharmacies,
      q:id ? services[0]?.nombre || '' : q, location, cities, nextPath:req.originalUrl });
  } catch (e) { next(e); }
});

app.get('/dolencias', async (req, res, next) => {
  try {
    const dolencias = hydrate('ailments', await query('SELECT * FROM ailments WHERE activo = 1 ORDER BY orden'));
    res.render('dolencias', { title: 'Dolencias · FarmaGuinea', dolencias });
  } catch (e) { next(e); }
});

app.get('/dolencias/:id', async (req, res, next) => {
  try {
    const rows = hydrate('ailments', await query('SELECT * FROM ailments WHERE id = ?', [req.params.id]));
    if (!rows.length) return res.status(404).render('404', { title: 'No encontrada' });
    res.render('dolencia', { title: `${rows[0].nombre} · FarmaGuinea`, d: rows[0] });
  } catch (e) { next(e); }
});

// ---------- Autenticación de farmacias ----------
const allowRecoveryRequest = passwordRecovery.createRequestLimiter();
const allowRecoverySubmission = passwordRecovery.createRequestLimiter();

function recoveryHeaders(req, res, next) {
  res.set('Cache-Control', 'no-store');
  res.set('Referrer-Policy', 'no-referrer');
  res.set('X-Robots-Tag', 'noindex, nofollow');
  next();
}

app.get('/recuperar-contrasena', recoveryHeaders, (req, res) => {
  res.render('recuperar-contrasena', {
    title: 'Recuperar contraseña · FarmaGuinea', area: req.query.area === 'admin' ? 'admin' : 'farmacia',
    error: null, sent: false,
  });
});

app.post('/recuperar-contrasena', recoveryHeaders, (req, res) => {
  const area = req.body.area === 'admin' ? 'admin' : 'farmacia';
  const render = (status, error, sent) => res.status(status).render('recuperar-contrasena', {
    title: 'Recuperar contraseña · FarmaGuinea', area, error, sent,
  });
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  if (email.length > 190 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return render(400, 'Introduce un correo electrónico válido.', false);
  }
  if (!allowRecoveryRequest(req.ip, email)) {
    return render(429, 'Demasiadas solicitudes. Espera 15 minutos antes de volver a intentarlo.', false);
  }
  if (!mail.configured()) {
    console.error('[password-recovery] SMTP no está configurado.');
    return render(503, 'La recuperación por correo no está disponible. Contacta con el administrador.', false);
  }
  passwordRecovery.requestPasswordReset(email, pool, mail.sendPasswordReset).catch((error) => {
    console.error('[password-recovery] Error al procesar la solicitud:', error.message);
  });
  return render(200, null, true);
});

app.get('/restablecer-contrasena', recoveryHeaders, (req, res) => {
  res.render('restablecer-contrasena', {
    title: 'Crear contraseña · FarmaGuinea', error: null, token: '', done: false, loginPath: '/acceder',
  });
});

app.post('/restablecer-contrasena', recoveryHeaders, async (req, res, next) => {
  const token = typeof req.body.token === 'string' ? req.body.token : '';
  const password = req.body.password;
  const render = (status, error, value = token) => res.status(status).render('restablecer-contrasena', {
    title: 'Crear contraseña · FarmaGuinea', error, token: value, done: false, loginPath: '/acceder',
  });
  try {
    if (!/^[a-f0-9]{64}$/.test(token)) return render(400, 'El enlace no es válido. Solicita uno nuevo.', '');
    if (!passwordRecovery.validPassword(password)) return render(400, 'La contraseña debe tener al menos 8 caracteres y un máximo de 72 bytes.');
    if (password !== req.body.confirm) return render(400, 'Las contraseñas no coinciden.');
    if (!allowRecoverySubmission(req.ip, token)) return render(429, 'Demasiados intentos. Espera 15 minutos antes de volver a intentarlo.');
    const role = await passwordRecovery.resetPassword(token, password, pool);
    if (!role) return render(400, 'El enlace ha caducado o ya se ha utilizado. Solicita uno nuevo.', '');
    return res.render('restablecer-contrasena', {
      title: 'Contraseña actualizada · FarmaGuinea', error: null, token: '', done: true,
      loginPath: role === 'admin' ? '/selema' : '/acceder',
    });
  } catch (error) { next(error); }
});

app.get('/acceder', (req, res) => {
  if (req.currentUser) return res.redirect('/panel');
  res.render('acceder', { title: 'Iniciar sesión · FarmaGuinea', error: null, next: req.query.next || '' });
});

app.post('/acceder', async (req, res, next) => {
  try {
    if (demasiadosIntentos(req)) return res.status(429).render('acceder', { title: 'Iniciar sesión · FarmaGuinea', error: 'Demasiados intentos. Espera unos minutos.', next: '' });
    const identifier = String(req.body.identifier || req.body.email || '').trim();
    const password = req.body.password || '';
    const dest = (req.body.next || '').startsWith('/') ? req.body.next : '/panel';
    const user = await auth.findUserByIdentifier(identifier);
    const ok = user && await auth.verifyPassword(password, user.password_hash);
    if (!ok) {
      return res.status(401).render('acceder', { title: 'Iniciar sesión · FarmaGuinea', error: 'Correo, teléfono o contraseña incorrectos.', next: req.body.next || '' });
    }
    if (user.estado === 'suspendida') {
      return res.status(403).render('acceder', { title: 'Iniciar sesión · FarmaGuinea', error: 'Tu cuenta está suspendida. Contacta con el administrador.', next: '' });
    }
    if (user.estado === 'rechazada') {
      return res.status(403).render('acceder', { title: 'Iniciar sesión · FarmaGuinea', error: 'La solicitud de tu farmacia fue rechazada. Contacta con FarmaGuinea si necesitas revisar el caso.', next: '' });
    }
    req.session.userId = user.id;
    req.session.authVersion = Number(user.session_version || 0);
    await auth.touchLastLogin(user.id);
    res.redirect(dest);
  } catch (e) { next(e); }
});

app.post('/salir', (req, res) => {
  req.session.destroy(() => res.redirect('/'));
});

// Registro inicial simplificado de farmacia; el perfil se completa después.
app.get('/registro', async (req, res, next) => {
  try {
    if (req.currentUser) return res.redirect('/panel');
    const cities = await query('SELECT * FROM cities ORDER BY orden');
    res.render('registro', { title: 'Registra tu farmacia · FarmaGuinea', cities, error: null, form: {}, startStep: 1 });
  } catch (e) { next(e); }
});

function tel240(v) {
  v = (v || '').trim();
  if (!v) return null;
  if (v.startsWith('+')) return v;
  const d = v.replace(/\D/g, '');
  return d ? '+240 ' + d : null;
}

app.post('/registro', async (req, res, next) => {
  try {
    const b = req.body;
    const form = {
      farmacia: (b.farmacia || '').trim(),
      owner_name: (b.owner_name || '').trim(),
      legal_representative: (b.legal_representative || '').trim(),
      city: typeof b.city === 'string' ? b.city.trim() : '',
      address: (b.address || '').trim(),
      street: neighborhood(typeof b.city === 'string' ? b.city.trim() : '', b),
      reference_point: (b.reference_point || '').trim(),
      ph_phone: (b.ph_phone || '').trim(),
      ph_whatsapp: (b.ph_whatsapp || b.ph_phone || '').trim(),
      description: (b.description || '').trim(),
      nombre: (b.nombre || '').trim(),
      email: (b.email || '').trim().toLowerCase(),
      telefono: (b.telefono || '').trim(),
      legalAccepted: b.legal_acceptance === '1',
    };
    const password = b.password || '';
    const fail = async (msg, step = 1) => {
      const cities = await getCities();
      return res.status(400).render('registro', { title: 'Registra tu farmacia · FarmaGuinea', cities, error: msg, form, startStep: step });
    };

    if (!form.farmacia) return fail('Indica el nombre de la farmacia.', 1);
    if (!locations.findCity(form.city, await getCities())) return fail('Selecciona una ciudad disponible para tu farmacia.', 1);
    if (!form.street) return fail('Selecciona un barrio o indica su nombre en «Otro barrio».', 1);
    if (form.ph_phone && !auth.normalizePhone(tel240(form.ph_phone))) return fail('Indica un teléfono de contacto válido.', 1);
    if (!form.nombre || !form.email || !password) return fail('Completa los datos de tu cuenta.', 2);
    if (!form.legalAccepted) return fail('Acepta los términos de uso para crear la cuenta.', 2);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return fail('Indica un correo electrónico válido.', 2);
    if (password.length < 8) return fail('La contraseña debe tener al menos 8 caracteres.', 2);
    const exists = await auth.findUserByEmail(form.email);
    if (exists) return fail('Ya existe una cuenta con ese correo.', 2);
    const accountPhone = form.telefono ? auth.normalizePhone(form.telefono) : null;
    if (form.telefono && !accountPhone) return fail('Indica un teléfono válido para la cuenta.', 2);
    if (accountPhone && await auth.phoneExists(accountPhone)) return fail('Ese teléfono ya está asociado a otra cuenta.', 2);

    // Captura opcional en el establecimiento.
    const { latitude, longitude } = pharmacyCoordinates(b) || { latitude: null, longitude: null };

    // Horario semanal
    const weekly = {};
    for (const d of oh.DAYS) {
      const open = (b['open_' + d.key] || '').trim();
      const close = (b['close_' + d.key] || '').trim();
      weekly[d.key] = (open && close) ? [{ open, close }] : [];
    }
    const is24h = b.is_24h === 'on' ? 1 : 0;

    // Crear la ficha de farmacia (pendiente) y el usuario vinculado.
    const phId = 'ph_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    await query(
      `INSERT INTO pharmacies
        (id, name, tipo_establecimiento, owner_name, legal_representative, city, address, street, reference_point,
         phone, whatsapp, email, license_number, license_doc, description,
         latitude, longitude, is_24h, weekly_schedule, estado, verified, created_date)
       VALUES (?,?,?,?,?,?,?,?,?,?,?, ?,NULL,NULL,?,?,?,?,?,'pendiente',0,NOW())`,
      [phId, form.farmacia, 'farmacia', form.owner_name || form.nombre || null, form.legal_representative || null,
       form.city || null,
       form.address || null, form.street || null, form.reference_point || null,
       tel240(form.ph_phone), tel240(form.ph_whatsapp), form.email,
       form.description || null,
       latitude, longitude, is24h, JSON.stringify(weekly)]
    );
    const createdUser = await auth.createUser({
      nombre: form.nombre, email: form.email, password,
      telefono: accountPhone, pharmacy_id: phId,
      rol: 'farmacia', estado: 'pendiente',
    });
    const badgeReferral = req.session && req.session.badgeReferral;
    if (badgeReferral && !analyticsOptedOut(req) && Date.now() - Number(badgeReferral.scannedAt) <= 30 * 24 * 60 * 60 * 1000) {
      incrementAnalytics('badge_registration', String(badgeReferral.pharmacyId)).catch((error) => {
        console.error('[analytics] No se pudo atribuir un alta a un distintivo:', error.message);
      });
    }
    if (req.session) delete req.session.badgeReferral;
    const phInfo = { name: form.farmacia, city: form.city };
    const userInfo = { nombre: form.nombre, email: form.email };
    mail.notifyAdminNewPharmacy(phInfo, userInfo).catch(() => {});
    mail.notifyPharmacyRegistered(userInfo, phInfo).catch(() => {});
    if (createdUser && req.session) {
      if (typeof req.session.regenerate === 'function') {
        await new Promise((resolve, reject) => req.session.regenerate((error) => error ? reject(error) : resolve()));
      }
      req.session.userId = createdUser.id;
      req.session.authVersion = Number(createdUser.session_version || 0);
      await auth.touchLastLogin(createdUser.id);
    }
    res.render('registro-ok', { title: 'Cuenta creada · FarmaGuinea' });
  } catch (e) { next(e); }
});

// ---------- Panel de la farmacia (protegido) ----------
app.get('/panel', auth.requireAuth, async (req, res, next) => {
  try {
    if (req.currentUser.rol === 'admin') return res.redirect('/selema');
    let pharmacy = null;
    if (req.currentUser.pharmacy_id) {
      const rows = hydrate('pharmacies', await query('SELECT * FROM pharmacies WHERE id = ? LIMIT 1', [req.currentUser.pharmacy_id]));
      pharmacy = rows[0] || null;
    }
    res.render('panel/dashboard', { title: 'Panel · FarmaGuinea', pharmacy, active: 'cuenta' });
  } catch (e) { next(e); }
});

// Utilidad: id corto para filas nuevas
function shortId(prefix) { return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

// Exige que el usuario tenga una farmacia vinculada
function requirePharmacy(req, res, next) {
  if (req.currentUser && req.currentUser.pharmacy_id) return next();
  return res.status(400).render('error', { title: 'Sin farmacia', message: 'Tu cuenta no tiene una farmacia vinculada todavía. Contacta con el administrador.' });
}

async function requireInventoryApi(req, res, next) {
  if (!req.currentUser) return res.status(401).json({ error: 'Inicia sesión para gestionar el inventario.' });
  if (!req.currentUser.pharmacy_id) return res.status(403).json({ error: 'Tu cuenta no tiene una farmacia vinculada.' });
  try {
    const rows = await query('SELECT license_doc, verified, estado FROM pharmacies WHERE id = ? LIMIT 1', [req.currentUser.pharmacy_id]);
    if (rows[0] && rows[0].estado === 'desactivada') return res.status(403).json({ error: 'Esta farmacia está desactivada por administración.', code: 'PHARMACY_DISABLED' });
    const legacyVerified = rows[0] && Number(rows[0].verified) === 1 && ['activa', 'aprobada', 'verificada', 'listada'].includes(String(rows[0].estado || '').toLowerCase());
    if (!rows[0] || (!rows[0].license_doc && !legacyVerified)) return res.status(403).json({ error: 'Sube el permiso del Ministerio desde Perfil para gestionar el inventario.', code: 'PERMIT_REQUIRED' });
    return next();
  } catch (error) { return next(error); }
}

async function requirePermitForInventoryPage(req, res, next) {
  try {
    const rows = await query('SELECT license_doc, verified, estado FROM pharmacies WHERE id = ? LIMIT 1', [req.currentUser.pharmacy_id]);
    if (rows[0] && rows[0].estado === 'desactivada') return res.redirect(303, '/panel?pharmacy=disabled');
    const legacyVerified = rows[0] && Number(rows[0].verified) === 1 && ['activa', 'aprobada', 'verificada', 'listada'].includes(String(rows[0].estado || '').toLowerCase());
    if (rows[0] && (rows[0].license_doc || legacyVerified)) return next();
    return res.redirect(303, '/panel/perfil?permit=required#permiso-sanitario');
  } catch (error) { return next(error); }
}

function requireInventoryToken(req, res, next) {
  const token = req.get('X-Inventory-Token');
  const expected = req.session.inventoryToken;
  if (!token || !expected || !/^[a-f0-9]{64}$/.test(token) || token.length !== expected.length ||
      !crypto.timingSafeEqual(Buffer.from(token), Buffer.from(expected))) {
    return res.status(403).json({ error: 'La sesión ha cambiado. Recarga el panel e inténtalo de nuevo.' });
  }
  next();
}

app.get('/api/scan/:code', requireInventoryApi, async (req, res, next) => {
  try {
    const result = await scanAndResolveMedicine(req.params.code, pool);
    if (result.medicine) {
      const links = await query('SELECT medication_id FROM global_medicine_catalog_links WHERE global_medicine_id = ?', [result.medicine.id]);
      result.catalogId = links.length ? links[0].medication_id : null;
    }
    res.json(result);
  } catch (error) {
    if (error instanceof BarcodeError) {
      return res.status(error.code === 'SOURCE_UNAVAILABLE' ? 503 : 400).json({ error: error.message, code: error.code });
    }
    next(error);
  }
});

app.get('/api/panel/inventory', requireInventoryApi, async (req, res, next) => {
  try {
    const pharmacyId = req.currentUser.pharmacy_id;
    const batches = await query(
      `SELECT b.id, b.pharmacy_laboratory, DATE_FORMAT(b.expiry_date, '%Y-%m-%d') AS expiry_date,
              b.stock_quantity, b.unit_price_xaf,
              DATE_FORMAT(b.client_updated_at, '%Y-%m-%dT%H:%i:%s.%fZ') AS client_updated_at,
              g.ean13, g.commercial_name, g.active_ingredients, g.image_url, l.medication_id
       FROM pharmacy_inventory_batches b JOIN global_medicines g ON g.id = b.medicine_id
       JOIN global_medicine_catalog_links l ON l.global_medicine_id = g.id
       WHERE b.pharmacy_id = ? ORDER BY g.commercial_name, b.expiry_date`, [pharmacyId]
    );
    const manualBatches = await query(
      `SELECT b.id, b.pharmacy_laboratory, DATE_FORMAT(b.expiry_date, '%Y-%m-%d') AS expiry_date,
              b.stock_quantity, b.unit_price_xaf,
              DATE_FORMAT(b.client_updated_at, '%Y-%m-%dT%H:%i:%s.%fZ') AS client_updated_at,
              m.id AS medication_id, m.nombre_comercial AS commercial_name,
              m.concentracion, m.forma, m.presentacion
       FROM pharmacy_manual_medicine_batches b JOIN medications m ON m.id = b.medication_id
       WHERE b.pharmacy_id = ? ORDER BY m.nombre_comercial, b.expiry_date`, [pharmacyId]
    );
    const products = await query(
      `SELECT id, category, brand, presentation, DATE_FORMAT(expiry_date, '%Y-%m-%d') AS expiry_date,
              stock_quantity, unit_price_xaf,
              DATE_FORMAT(client_updated_at, '%Y-%m-%dT%H:%i:%s.%fZ') AS client_updated_at
       FROM pharmacy_products WHERE pharmacy_id = ? ORDER BY category, brand, presentation`, [pharmacyId]
    );
    const meds = hydrate('medications', await query(
      'SELECT m.id, m.nombre_comercial, m.concentracion, m.forma, m.presentacion, m.principio_activo, m.sinonimos, m.activo FROM medications m WHERE m.activo = 1 AND NOT EXISTS (SELECT 1 FROM pharmacy_products p WHERE p.catalog_id = m.id) ORDER BY m.nombre_comercial'
    ));
    if (!req.session.inventoryToken) req.session.inventoryToken = crypto.randomBytes(32).toString('hex');
    res.json({ pharmacyId, userId: String(req.currentUser.id), token: req.session.inventoryToken, batches, manualBatches, meds, products, productCategories: PRODUCT_CATEGORIES });
  } catch (error) { next(error); }
});

app.post('/api/panel/inventory/batches', requireInventoryApi, requireInventoryToken, async (req, res, next) => {
  try {
    const result = await saveBatch(pool, req.currentUser.pharmacy_id, req.body);
    if (result.publishedMedicineId) {
      push.notifyNewMedicine(query, req.currentUser.pharmacy_id, result.publishedMedicineId).catch((error) => {
        console.error('Could not notify pharmacy followers about a new medicine', {
          pharmacyId: req.currentUser.pharmacy_id, medicineId: result.publishedMedicineId, message: error.message,
        });
      });
    }
    res.json({ saved: true });
  } catch (error) {
    if (error instanceof InventoryError) return res.status(error.status).json({ error: error.message, code: error.code });
    next(error);
  }
});

app.post('/api/panel/inventory/products', requireInventoryApi, requireInventoryToken, async (req, res, next) => {
  try {
    await saveProduct(pool, req.currentUser.pharmacy_id, req.body);
    res.json({ saved: true });
  } catch (error) {
    if (error instanceof InventoryError) return res.status(error.status).json({ error: error.message, code: error.code });
    next(error);
  }
});

app.post('/api/panel/medicine-suggestions', requireInventoryApi, requireInventoryToken, async (req, res, next) => {
  try {
    await medicineAliases.submit(req.currentUser.pharmacy_id, req.body);
    res.status(201).json({ submitted: true });
  } catch (error) {
    if (error.statusCode) return res.status(error.statusCode).json({ error: error.message });
    next(error);
  }
});

// ----- Mi stock -----
app.get('/panel/stock', auth.requireAuth, requirePharmacy, requirePermitForInventoryPage, async (req, res, next) => {
  try {
    const phId = req.currentUser.pharmacy_id;
    const stock = await query(
      `SELECT ps.*, m.nombre_comercial, m.concentracion, m.requiere_receta
       FROM pharmacy_stock ps JOIN medications m ON m.id = ps.medicine_id
       WHERE ps.farmacia_id = ? AND ps.is_demo = 0
         AND NOT EXISTS (
           SELECT 1 FROM pharmacy_inventory_batches b
           JOIN global_medicine_catalog_links l ON l.global_medicine_id = b.medicine_id
           WHERE b.pharmacy_id = ps.farmacia_id AND l.medication_id = ps.medicine_id
         ) AND NOT EXISTS (
           SELECT 1 FROM pharmacy_manual_medicine_batches b
           WHERE b.pharmacy_id = ps.farmacia_id AND b.medication_id = ps.medicine_id
         ) ORDER BY m.nombre_comercial`, [phId]
    );
    res.set('Cache-Control', 'no-store');
    res.render('panel/stock', { title: 'Mi stock · Panel', stock, active: 'cuenta', flash: req.query.ok || null });
  } catch (e) { next(e); }
});

app.post('/panel/stock', auth.requireAuth, requirePharmacy, requirePermitForInventoryPage, (req, res) => {
  res.status(409).render('error', { title: 'Confirma el inventario', message: 'Abre Mi stock y registra la disponibilidad y fecha de caducidad.' });
});

const inventoryImport = require('./src/inventoryImport');
const importUpload = multer({ storage: multer.memoryStorage(), limits: {
  fileSize: 3 * 1024 * 1024, files: 1, fields: 1, fieldSize: 512 * 1024
} }).single('file');

function registerImport(url, guards, admin) {
  const target = req => admin ? req.params.phId : req.currentUser.pharmacy_id;
  app.get(url, ...guards, async (req,res,next) => {
    try {
      const [pharmacy] = await query('SELECT name FROM pharmacies WHERE id=?',[target(req)]);
      if (!pharmacy) return res.sendStatus(404);
      req.session.inventoryToken ||= crypto.randomBytes(32).toString('hex');
      res.set('Cache-Control','no-store').render('panel/import', {
        token:req.session.inventoryToken, pharmacy, back:admin ? '/selema/farmacias' : '/panel/stock'
      });
    } catch (err) { next(err); }
  });
  app.post(url, ...guards, requireInventoryToken, (req,res,next) => {
    importUpload(req,res,async error => {
      if (error) return res.status(400).json({error:'Comprueba el archivo y su tamaño máximo de 3 MB.'});
      try {
        let selected = null;
        if (req.body?.selected !== undefined) {
          try { selected = JSON.parse(req.body.selected); } catch { selected = null; }
          if (!selected || typeof selected !== 'object' || Array.isArray(selected))
            return res.status(400).json({error:'Selección no válida.'});
        }
        const rows = await inventoryImport.readFile(req.file);
        res.set('Cache-Control','no-store').json(await inventoryImport.run(pool,target(req),rows,selected));
      } catch (err) {
        if (err instanceof InventoryError) return res.status(err.status).json({error:err.message});
        next(err);
      }
    });
  });
}
registerImport('/panel/stock/importar',[auth.requireAuth,requirePharmacy,requirePermitForInventoryPage],false);
registerImport('/selema/farmacias/:phId/importar',[requireAdminArea],true);


app.post('/panel/stock/:id/borrar', auth.requireAuth, requirePharmacy, requirePermitForInventoryPage, async (req, res, next) => {
  try {
    await query('DELETE FROM pharmacy_stock WHERE id=? AND farmacia_id=? AND is_demo=0', [req.params.id, req.currentUser.pharmacy_id]);
    res.redirect('/panel/stock?ok=borrado');
  } catch (e) { next(e); }
});

app.post('/panel/stock/:id', auth.requireAuth, requirePharmacy, requirePermitForInventoryPage, (req, res) => {
  res.status(409).render('error', { title: 'Confirma el inventario', message: 'Abre Mi stock y registra la disponibilidad y fecha de caducidad.' });
});

// ----- Perfil y horarios -----
function profileDutyMonth(value) {
  const fallback = oh.nowParts().isoDate.slice(0, 7);
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(String(value || '')) ? String(value) : fallback;
  const [year, number] = month.split('-').map(Number);
  const lastDay = new Date(Date.UTC(year, number, 0)).getUTCDate();
  return { month, start: `${month}-01`, end: `${month}-${String(lastDay).padStart(2, '0')}` };
}

function dutyShiftsForMonth(shifts, month) {
  const { start, end } = profileDutyMonth(month);
  return (Array.isArray(shifts) ? shifts : []).filter((shift) => {
    const from = String(shift.start || '');
    const to = String(shift.end || shift.start || '');
    return from <= end && to >= start;
  }).map((shift) => ({
    start: String(shift.start || '') < start ? start : shift.start,
    end: String(shift.end || shift.start || '') > end ? end : (shift.end || shift.start),
  }));
}

app.get('/panel/perfil', auth.requireAuth, requirePharmacy, async (req, res, next) => {
  try {
    const rows = hydrate('pharmacies', await query('SELECT * FROM pharmacies WHERE id = ? LIMIT 1', [req.currentUser.pharmacy_id]));
    const pharmacy = rows[0] ? { ...rows[0], owner_name: rows[0].owner_name || req.currentUser.nombre || '' } : null;
    const cities = await query('SELECT * FROM cities ORDER BY orden');
    const selectedMonth = profileDutyMonth(req.query.dutyMonth);
    const confirmation = pharmacy ? await query('SELECT confirmed_at FROM pharmacy_duty_confirmations WHERE pharmacy_id = ? AND duty_month = ? LIMIT 1', [pharmacy.id, selectedMonth.month]) : [];
    res.render('panel/perfil', {
      title: 'Perfil y horarios · Panel',
      pharmacy,
      dutyMonth: selectedMonth.month,
      dutyMonthEnd: selectedMonth.end,
      dutyMonthShifts: dutyShiftsForMonth(pharmacy && pharmacy.duty_shifts, req.query.dutyMonth),
      dutyMonthConfirmed: Boolean(confirmation.length),
      accountUser: { email: req.currentUser.email, telefono: req.currentUser.telefono },
      accountPhoneFlash: req.query.accountPhone || null,
      cities,
      dias: oh.DAYS,
      active: 'cuenta',
      flash: req.query.ok || null,
      permitFlash: req.query.permit || null,
      error: req.query.error === 'duty'
        ? 'Revisa las fechas: deben pertenecer al mes seleccionado y el final no puede ser anterior al inicio.'
        : req.query.error === 'profile' ? 'Indica el nombre de la farmacia y el de la persona responsable.' : null,
    });
  } catch (e) { next(e); }
});

app.post('/panel/perfil/permiso', auth.requireAuth, requirePharmacy, uploadDoc, async (req, res, next) => {
  let uploadedPath = null;
  try {
    if (req.uploadError) return res.redirect(303, '/panel/perfil?permit=upload-error#permiso-sanitario');
    if (!req.file) return res.redirect(303, '/panel/perfil?permit=missing#permiso-sanitario');
    uploadedPath = path.join(UPLOAD_DIR, path.basename(req.file.filename));
    const licenseNumber = String(req.body.license_number || '').trim();
    if (!licenseNumber || licenseNumber.length > 60) {
      try { fs.unlinkSync(uploadedPath); } catch (error) {}
      return res.redirect(303, '/panel/perfil?permit=number#permiso-sanitario');
    }
    if (!esDocumentoAutorizacionValido(uploadedPath, req.file.mimetype)) {
      try { fs.unlinkSync(uploadedPath); } catch (error) {}
      return res.redirect(303, '/panel/perfil?permit=invalid#permiso-sanitario');
    }
    const current = await query('SELECT license_doc FROM pharmacies WHERE id = ? LIMIT 1', [req.currentUser.pharmacy_id]);
    if (!current.length) {
      try { fs.unlinkSync(uploadedPath); } catch (error) {}
      return res.status(404).render('error', { title: 'Farmacia no encontrada', message: 'No encontramos la farmacia asociada a esta cuenta.' });
    }
    if (current[0].license_doc) {
      try { fs.unlinkSync(uploadedPath); } catch (error) {}
      return res.redirect(303, '/panel/perfil?permit=already-received#permiso-sanitario');
    }
    const saved = await query(
      "UPDATE pharmacies SET license_number = ?, license_doc = ?, license_review_status = 'pending', license_reviewed_by = NULL, license_reviewed_at = NULL, license_review_note = NULL, verified = 0 WHERE id = ? AND (license_doc IS NULL OR license_doc = '')",
      [licenseNumber, req.file.filename, req.currentUser.pharmacy_id]
    );
    if (!saved.affectedRows) {
      try { fs.unlinkSync(uploadedPath); } catch (error) {}
      return res.redirect(303, '/panel/perfil?permit=already-received#permiso-sanitario');
    }
    const ph = (await query('SELECT name, city, license_number FROM pharmacies WHERE id = ? LIMIT 1', [req.currentUser.pharmacy_id]))[0] || {};
    mail.notifyAdminPermitUploaded(ph, { nombre: req.currentUser.nombre, email: req.currentUser.email }).catch((error) => {
      console.error('[mail] No se pudo avisar del permiso pendiente:', error.message);
    });
    return res.redirect(303, '/panel/perfil?permit=received#permiso-sanitario');
  } catch (error) {
    if (uploadedPath) { try { fs.unlinkSync(uploadedPath); } catch (cleanupError) {} }
    return next(error);
  }
});

app.post('/panel/perfil', auth.requireAuth, requirePharmacy, async (req, res, next) => {
  try {
    const b = req.body;
    if (!String(b.name || '').trim() || !String(b.owner_name || '').trim()) return res.redirect('/panel/perfil?error=profile');
    const weekly = oh.scheduleFromForm(b);
    // Guardias: pares start/end
    const selectedDutyMonth = profileDutyMonth(b.duty_month);
    const confirmDutyMonth = b.confirm_duty_month === 'on';
    const starts = confirmDutyMonth ? [].concat(b.duty_start || []) : [];
    const ends = confirmDutyMonth ? [].concat(b.duty_end || []) : [];
    const dutyForMonth = [];
    for (let i = 0; i < starts.length; i++) {
      const start = (starts[i] || '').trim();
      const end = (ends[i] || '').trim() || start;
      if (!start && !end) continue;
      const validDate = (value) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
        const [year, month, day] = value.split('-').map(Number);
        const date = new Date(Date.UTC(year, month - 1, day));
        return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
      };
      if (!validDate(start) || !validDate(end) || start < selectedDutyMonth.start || start > selectedDutyMonth.end || end < selectedDutyMonth.start || end > selectedDutyMonth.end || end < start) {
        return res.redirect('/panel/perfil?error=duty&dutyMonth=' + encodeURIComponent(selectedDutyMonth.month));
      }
      dutyForMonth.push({ start, end });
    }
    const existingRows = hydrate('pharmacies', await query('SELECT * FROM pharmacies WHERE id = ? LIMIT 1', [req.currentUser.pharmacy_id]));
    if (!existingRows.length) throw new Error('No se encontró la farmacia vinculada a la cuenta.');
    const previousDuty = existingRows[0].duty_shifts || [];
    const duty = confirmDutyMonth ? [...previousDuty.flatMap((shift) => {
      const from = String(shift.start || '');
      const to = String(shift.end || shift.start || '');
      if (from > selectedDutyMonth.end || to < selectedDutyMonth.start) return [shift];
      const preserved = [];
      if (from < selectedDutyMonth.start) {
        const dayBefore = new Date(Date.parse(selectedDutyMonth.start + 'T00:00:00Z') - 86400000).toISOString().slice(0, 10);
        preserved.push({ start: from, end: dayBefore });
      }
      if (to > selectedDutyMonth.end) {
        const dayAfter = new Date(Date.parse(selectedDutyMonth.end + 'T00:00:00Z') + 86400000).toISOString().slice(0, 10);
        preserved.push({ start: dayAfter, end: to });
      }
      return preserved;
    }), ...dutyForMonth].sort((a, b) => a.start.localeCompare(b.start)) : previousDuty;
    const city = typeof b.city === 'string' ? b.city.trim() : '';
    const cities = await getCities();
    const street = neighborhood(city, b);
    const validCity = locations.findCity(city, cities);
    if (!validCity || !street) {
      if (!existingRows.length) throw new Error('No se encontró la farmacia vinculada a la cuenta.');
      const pharmacy = { ...existingRows[0] };
      for (const field of ['name', 'owner_name', 'street', 'city', 'reference_point', 'phone', 'whatsapp', 'email']) {
        pharmacy[field] = typeof b[field] === 'string' ? b[field] : '';
      }
      pharmacy.street = street;
      pharmacy.weekly_schedule = weekly;
      pharmacy.duty_shifts = duty;
      pharmacy.is_24h = b.is_24h === 'on';
      return res.status(400).render('panel/perfil', {
        title: 'Perfil y horarios · Panel', pharmacy,
        dutyMonth: selectedDutyMonth.month,
        dutyMonthEnd: selectedDutyMonth.end,
        dutyMonthShifts: dutyShiftsForMonth(duty, selectedDutyMonth.month),
        dutyMonthConfirmed: false,
        accountUser: { email: req.currentUser.email, telefono: req.currentUser.telefono },
        accountPhoneFlash: null, cities, dias: oh.DAYS, active: 'cuenta', flash: null,
        error: validCity ? 'Selecciona un barrio o indica su nombre en «Otro barrio».' : 'Selecciona una ciudad disponible para tu farmacia.',
      });
    }
    const captured = pharmacyCoordinates(b);
    const movedCity = city !== existingRows[0].city;
    await query(
      `UPDATE pharmacies SET
        latitude=IF(?, ?, latitude), longitude=IF(?, ?, longitude),
        name=?, tipo_establecimiento=?, owner_name=?, street=?, city=?,
        reference_point=?, phone=?, whatsapp=?, email=?, is_24h=?,
        weekly_schedule=?, duty_shifts=?,
        demo_weekly_schedule=CASE WHEN ?=1 THEN NULL ELSE demo_weekly_schedule END,
        demo_on_duty=CASE WHEN ?=1 THEN 0 ELSE demo_on_duty END, updated_date=NOW()
       WHERE id=?`,
      [
        Boolean(captured || movedCity), captured?.latitude ?? null,
        Boolean(captured || movedCity), captured?.longitude ?? null,
        (b.name || '').trim() || 'Mi farmacia',
        'farmacia',
        (b.owner_name || '').trim() || null,
        street,
        city,
        (b.reference_point || '').trim() || null,
        (b.phone || '').trim() || null,
        (b.whatsapp || '').trim() || null,
        (b.email || '').trim() || null,
        b.is_24h === 'on' ? 1 : 0,
        JSON.stringify(weekly),
        JSON.stringify(duty),
        b.confirm_real_schedule === 'on' ? 1 : 0,
        b.confirm_real_schedule === 'on' ? 1 : 0,
        req.currentUser.pharmacy_id,
      ]
    );
    if (confirmDutyMonth) {
      await query(
        `INSERT INTO pharmacy_duty_confirmations (pharmacy_id, duty_month, confirmed_at) VALUES (?, ?, NOW())
         ON DUPLICATE KEY UPDATE confirmed_at=NOW()`,
        [req.currentUser.pharmacy_id, selectedDutyMonth.month]
      );
    }
    res.redirect('/panel/perfil?ok=1');
  } catch (e) { next(e); }
});

app.post('/panel/cuenta/telefono', auth.requireAuth, requirePharmacy, async (req, res, next) => {
  try {
    const rawPhone = String(req.body.telefono || '').trim();
    const phone = rawPhone ? auth.normalizePhone(rawPhone) : null;
    if (rawPhone && !phone) return res.redirect('/panel/perfil?accountPhone=invalid');
    if (phone && await auth.phoneExists(phone, req.currentUser.id)) {
      return res.redirect('/panel/perfil?accountPhone=exists');
    }
    await query('UPDATE pharmacy_users SET telefono = ? WHERE id = ?', [phone, req.currentUser.id]);
    return res.redirect('/panel/perfil?accountPhone=updated');
  } catch (e) { next(e); }
});

// ----- Servicios y precios -----
app.get('/panel/servicios', auth.requireAuth, requirePharmacy, requirePermitForInventoryPage, async (req, res, next) => {
  try {
    const phId = req.currentUser.pharmacy_id;
    const items = await query(
      `SELECT psv.*, sc.nombre FROM pharmacy_services psv JOIN services_catalog sc ON sc.id = psv.servicio_id
       WHERE psv.farmacia_id = ? ORDER BY sc.nombre`, [phId]
    );
    const catalogo = await query('SELECT id, nombre FROM services_catalog WHERE activo = 1 ORDER BY nombre');
    res.render('panel/servicios', { title: 'Servicios y precios · Panel', items, catalogo, active: 'cuenta', flash: req.query.ok || null });
  } catch (e) { next(e); }
});

app.post('/panel/servicios', auth.requireAuth, requirePharmacy, requirePermitForInventoryPage, async (req, res, next) => {
  try {
    const phId = req.currentUser.pharmacy_id;
    const sid = (req.body.servicio_id || '').trim();
    const precio = req.body.precio_xaf ? parseInt(req.body.precio_xaf, 10) : null;
    const horario = (req.body.horario || '').trim() || null;
    const disponible = req.body.disponible === 'no' ? 'no' : 'si';
    if (!sid) return res.redirect('/panel/servicios');
    const sv = await query('SELECT id FROM services_catalog WHERE id = ? AND activo = 1', [sid]);
    if (!sv.length) return res.redirect('/panel/servicios');
    const ex = await query('SELECT id FROM pharmacy_services WHERE farmacia_id = ? AND servicio_id = ? LIMIT 1', [phId, sid]);
    if (ex.length) {
      await query('UPDATE pharmacy_services SET precio_xaf=?, horario=?, disponible=? WHERE id=?', [precio, horario, disponible, ex[0].id]);
    } else {
      await query('INSERT INTO pharmacy_services (id, farmacia_id, servicio_id, disponible, precio_xaf, horario) VALUES (?,?,?,?,?,?)', [shortId('sv_'), phId, sid, disponible, precio, horario]);
    }
    res.redirect('/panel/servicios?ok=1');
  } catch (e) { next(e); }
});

app.post('/panel/servicios/:id/borrar', auth.requireAuth, requirePharmacy, requirePermitForInventoryPage, async (req, res, next) => {
  try {
    await query('DELETE FROM pharmacy_services WHERE id=? AND farmacia_id=?', [req.params.id, req.currentUser.pharmacy_id]);
    res.redirect('/panel/servicios?ok=1');
  } catch (e) { next(e); }
});

app.post('/panel/servicios/:id', auth.requireAuth, requirePharmacy, requirePermitForInventoryPage, async (req, res, next) => {
  try {
    const precio = req.body.precio_xaf ? parseInt(req.body.precio_xaf, 10) : null;
    const horario = (req.body.horario || '').trim() || null;
    const disponible = req.body.disponible === 'no' ? 'no' : 'si';
    await query('UPDATE pharmacy_services SET precio_xaf=?, horario=?, disponible=? WHERE id=? AND farmacia_id=?', [precio, horario, disponible, req.params.id, req.currentUser.pharmacy_id]);
    res.redirect('/panel/servicios?ok=1');
  } catch (e) { next(e); }
});

// ----- Estadísticas -----
app.get('/panel/estadisticas', auth.requireAuth, requirePharmacy, async (req, res, next) => {
  try {
    const phId = req.currentUser.pharmacy_id;
    const totals = await query('SELECT tipo, COUNT(*) AS n FROM pharmacy_events WHERE farmacia_id = ? GROUP BY tipo', [phId]);
    const t = { view: 0, whatsapp: 0, telefono: 0 };
    totals.forEach((r) => { t[r.tipo] = r.n; });
    const rows = await query(
      `SELECT DATE_FORMAT(created_date, '%Y-%m-%d') AS d, COUNT(*) AS n FROM pharmacy_events
       WHERE farmacia_id = ? AND tipo = 'view' AND created_date >= (CURDATE() - INTERVAL 13 DAY)
       GROUP BY d`, [phId]
    );
    // Construir serie de 14 días (hoy incluido)
    const byDay = {};
    rows.forEach((r) => { byDay[r.d] = r.n; });
    const pad = (n) => String(n).padStart(2, '0');
    const dias = [];
    for (let i = 13; i >= 0; i--) {
      const dt = new Date(Date.now() - i * 86400000);
      const key = `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
      dias.push({ key, label: String(dt.getDate()), n: byDay[key] || 0 });
    }
    res.render('panel/estadisticas', { title: 'Estadísticas · Panel', t, dias, active: 'cuenta' });
  } catch (e) { next(e); }
});

// ---------- Área de administración (/selema, con login propio) ----------
function requireAdminArea(req, res, next) {
  if (!(req.currentUser && req.currentUser.rol === 'admin')) return res.redirect('/selema');
  if (req.currentUser.must_change_password && req.path !== '/selema/cambiar-clave') return res.redirect('/selema/cambiar-clave');
  return next();
}

require('./src/agent-tracking').register(app, { pool, query, mail, requireAdminArea, requireAdminCsrf });

app.get('/selema/medicamentos/sugerencias', requireAdminArea, async (req, res, next) => {
  try {
    const allowed = ['pending', 'approved', 'rejected'];
    const status = allowed.includes(req.query.estado) ? req.query.estado : 'pending';
    const [suggestions, medications] = await Promise.all([
      medicineAliases.list(status),
      query('SELECT id, nombre_comercial, principio_activo, concentracion FROM medications WHERE activo=1 ORDER BY nombre_comercial'),
    ]);
    res.render('admin/medicamentos-sugerencias', {
      title: 'Nombres de medicamentos · Administración', suggestions,
      medications: hydrate('medications', medications), status, categories: CATEGORIAS, flash: req.query.ok || null,
    });
  } catch (error) { next(error); }
});

app.post('/selema/medicamentos/sugerencias/:id/revisar', requireAdminArea, requireAdminCsrf, async (req, res, next) => {
  try {
    await medicineAliases.review(req.params.id, req.currentUser.id, req.body, CATEGORIAS);
    return res.redirect('/selema/medicamentos/sugerencias?estado=pending&ok=reviewed');
  } catch (error) {
    if (error.statusCode) return res.status(error.statusCode).send(error.message);
    next(error);
  }
});

app.get('/selema/estadisticas', requireAdminArea, async (req, res, next) => {
  try {
    const period=[1,7,14,30,90].includes(Number(req.query.days))?Number(req.query.days):30;
    const [eventRows, dailyRows] = await Promise.all([
      query(
        `SELECT event_name, dimension, SUM(event_count) AS total
         FROM analytics_daily
         WHERE event_date >= UTC_DATE() - INTERVAL ? DAY
         GROUP BY event_name, dimension`,[period-1]
      ),
      query(
        `SELECT DATE_FORMAT(event_date, '%Y-%m-%d') AS event_date,
                SUM(CASE WHEN event_name = 'page_view' THEN event_count ELSE 0 END) AS views,
                SUM(CASE WHEN event_name = 'aud_start' THEN event_count ELSE 0 END) AS sessions,
                SUM(CASE WHEN event_name = 'pwa_installed' THEN event_count ELSE 0 END) AS installs
         FROM analytics_daily
         WHERE event_date >= UTC_DATE() - INTERVAL ? DAY
         GROUP BY event_date
         ORDER BY event_date`,[period-1]
      ),
    ]);

    const totals = {
      visits: 0,
      installs: 0,
      searches: 0,
      contacts: 0,
      installPrompts: 0,
      installAccepted: 0,
      installDismissed: 0,
      pwaOpens: 0,
      noResultSearches: 0,
      laboratoryFilters: 0,
      outcomeFound: 0,
      outcomeNotFound: 0,
      appShares: 0,
      whatsapp: 0,
      phone: 0,
      countryHeadersMissing: 0,
    };
    const pages = [];
    eventRows.forEach((row) => {
      const count = Number(row.total) || 0;
      if (row.event_name === 'page_view') {
        totals.visits += count;
        const label = analytics.PAGE_LABELS[row.dimension];
        if (label) pages.push({ label, count });
      } else if (row.event_name === 'pwa_installed') {
        totals.installs += count;
      } else if (row.event_name === 'search_submitted') {
        totals.searches += count;
      } else if (row.event_name === 'search_no_results') {
        totals.noResultSearches += count;
      } else if (row.event_name === 'laboratory_filter_used') {
        totals.laboratoryFilters += count;
      } else if (row.event_name === 'search_outcome_found') {
        totals.outcomeFound += count;
      } else if (row.event_name === 'search_outcome_not_found') {
        totals.outcomeNotFound += count;
      } else if (row.event_name === 'app_share_started') {
        totals.appShares += count;
      } else if (row.event_name === 'pwa_install_prompt') {
        totals.installPrompts += count;
      } else if (row.event_name === 'pwa_install_accepted') {
        totals.installAccepted += count;
      } else if (row.event_name === 'pwa_install_dismissed') {
        totals.installDismissed += count;
      } else if (row.event_name === 'pwa_opened') {
        totals.pwaOpens += count;
      } else if (row.event_name === 'pharmacy_contact') {
        totals.contacts += count;
        if (row.dimension === 'whatsapp') totals.whatsapp += count;
        if (row.dimension === 'telefono') totals.phone += count;
      } else if (row.event_name === 'page_view_country_header_missing') {
        totals.countryHeadersMissing += count;
      }
    });
    const countryTotals = eventRows
      .filter((row) => row.event_name === 'page_view_country')
      .map((row) => ({ code: analytics.countryCode(row.dimension), label: analytics.countryLabel(row.dimension), count: Number(row.total) || 0 }))
      .filter((row) => row.code && row.count > 0)
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'es'));
    const dimensionTotals = (eventName, labels) => eventRows
      .filter((row) => row.event_name === eventName)
      .map((row) => ({ key: String(row.dimension || 'unknown'), label: labels[String(row.dimension || 'unknown')] || String(row.dimension || 'Desconocido'), count: Number(row.total) || 0 }))
      .filter((row) => row.count > 0)
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'es'));
    const devices = dimensionTotals('page_view_device', { mobile: 'Móvil', tablet: 'Tableta', desktop: 'Ordenador', unknown: 'Desconocido' });
    const platforms = dimensionTotals('page_view_platform', { android: 'Android', ios: 'iOS', windows: 'Windows', macos: 'macOS', chromeos: 'ChromeOS', linux: 'Linux', unknown: 'Desconocido' });
    const browsers = dimensionTotals('page_view_browser', { chrome: 'Chrome', safari: 'Safari', edge: 'Edge', firefox: 'Firefox', samsung: 'Samsung Internet', opera: 'Opera', unknown: 'Desconocido' });
    pages.sort((a, b) => b.count - a.count);

    const byDate = Object.create(null);
    dailyRows.forEach((row) => {
      byDate[row.event_date] = {
        views: Number(row.views) || 0, sessions:Number(row.sessions)||0,
        installs: Number(row.installs) || 0,
      };
    });
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const days = [];
    for (let offset = period-1; offset >= 0; offset--) {
      const date = new Date(today.getTime() - offset * 86400000);
      const key = date.toISOString().slice(0, 10);
      days.push({
        date: key,
        label: String(date.getUTCDate()),
        sessions: byDate[key]?.sessions || 0,
        views: byDate[key] ? byDate[key].views : 0,
        installs: byDate[key] ? byDate[key].installs : 0,
      });
    }

    res.render('admin/estadisticas', {
      title: 'Estadísticas del sitio · Admin',
      activeAdmin: 'analytics',
      period, audience:audience.summary(eventRows),
      totals,
      pages,
      countries: countryTotals,
      devices,
      platforms,
      browsers,
      days,
    });
  } catch (error) { next(error); }
});

app.get('/selema/codigos-qr', requireAdminArea, async (req, res, next) => {
  try {
    const pharmacies = await query(
      `SELECT p.id, p.name, p.city, p.estado, p.verified,
         (SELECT COUNT(DISTINCT i.medicine_id)
          FROM pharmacy_public_inventory i JOIN medications m ON m.id = i.medicine_id
          WHERE i.farmacia_id = p.id AND i.is_available = 1 AND m.activo = 1) AS medicine_count,
         (SELECT COUNT(DISTINCT LOWER(TRIM(m.categoria)))
          FROM pharmacy_public_inventory i JOIN medications m ON m.id = i.medicine_id
          WHERE i.farmacia_id = p.id AND i.is_available = 1 AND m.activo = 1
            AND m.categoria IS NOT NULL AND TRIM(m.categoria) <> '') AS medicine_category_count,
         (SELECT COUNT(*) FROM pharmacy_products pp
          WHERE pp.pharmacy_id = p.id AND pp.stock_quantity > 0) AS product_count,
         CASE WHEN p.whatsapp IS NOT NULL AND TRIM(p.whatsapp) <> '' THEN 1 ELSE 0 END AS has_whatsapp,
         CASE WHEN p.city IS NOT NULL AND TRIM(p.city) <> ''
           AND (COALESCE(NULLIF(TRIM(p.street), ''), NULLIF(TRIM(p.address), '')) IS NOT NULL)
           AND (COALESCE(NULLIF(TRIM(p.phone), ''), NULLIF(TRIM(p.whatsapp), '')) IS NOT NULL)
           AND p.weekly_schedule IS NOT NULL AND JSON_LENGTH(p.weekly_schedule) > 0
           THEN 1 ELSE 0 END AS profile_complete,
         CASE WHEN EXISTS (
           SELECT 1 FROM pharmacy_inventory_batches b
           WHERE b.pharmacy_id = p.id AND b.client_updated_at >= UTC_TIMESTAMP() - INTERVAL 30 DAY
         ) OR EXISTS (
           SELECT 1 FROM pharmacy_manual_medicine_batches mb
           WHERE mb.pharmacy_id = p.id AND mb.client_updated_at >= UTC_TIMESTAMP() - INTERVAL 30 DAY
         ) OR EXISTS (
           SELECT 1 FROM pharmacy_products pp
           WHERE pp.pharmacy_id = p.id AND pp.client_updated_at >= UTC_TIMESTAMP() - INTERVAL 30 DAY
         ) THEN 1 ELSE 0 END AS inventory_recent
       FROM pharmacies p ORDER BY p.name`
    );
    const badgeCounts = await query(
      `SELECT event_name, dimension, SUM(event_count) AS total
       FROM analytics_daily
       WHERE event_name IN ('badge_scan', 'badge_registration')
       GROUP BY event_name, dimension`
    );
    const countsByPharmacy = Object.create(null);
    badgeCounts.forEach((row) => {
      const id = String(row.dimension || '');
      if (!countsByPharmacy[id]) countsByPharmacy[id] = { scans: 0, registrations: 0 };
      if (row.event_name === 'badge_scan') countsByPharmacy[id].scans = Number(row.total) || 0;
      if (row.event_name === 'badge_registration') countsByPharmacy[id].registrations = Number(row.total) || 0;
    });
    pharmacies.forEach((pharmacy) => {
      pharmacy.badgeCounts = countsByPharmacy[String(pharmacy.id)] || { scans: 0, registrations: 0 };
    });
    res.render('admin/qr', { title: 'Distintivos QR · Admin', pharmacies });
  } catch (error) { next(error); }
});

app.get('/selema/farmacias/:phId/distintivo.pdf', requireAdminArea, async (req, res, next) => {
  try {
    const rows = await query(
      `SELECT p.id, p.name, p.city, p.estado, p.verified,
         (SELECT COUNT(DISTINCT i.medicine_id)
          FROM pharmacy_public_inventory i JOIN medications m ON m.id = i.medicine_id
          WHERE i.farmacia_id = p.id AND i.is_available = 1 AND m.activo = 1) AS medicine_count,
         (SELECT COUNT(DISTINCT LOWER(TRIM(m.categoria)))
          FROM pharmacy_public_inventory i JOIN medications m ON m.id = i.medicine_id
          WHERE i.farmacia_id = p.id AND i.is_available = 1 AND m.activo = 1
            AND m.categoria IS NOT NULL AND TRIM(m.categoria) <> '') AS medicine_category_count,
         (SELECT COUNT(*) FROM pharmacy_products pp
          WHERE pp.pharmacy_id = p.id AND pp.stock_quantity > 0) AS product_count,
         CASE WHEN p.whatsapp IS NOT NULL AND TRIM(p.whatsapp) <> '' THEN 1 ELSE 0 END AS has_whatsapp,
         CASE WHEN p.city IS NOT NULL AND TRIM(p.city) <> ''
           AND (COALESCE(NULLIF(TRIM(p.street), ''), NULLIF(TRIM(p.address), '')) IS NOT NULL)
           AND (COALESCE(NULLIF(TRIM(p.phone), ''), NULLIF(TRIM(p.whatsapp), '')) IS NOT NULL)
           AND p.weekly_schedule IS NOT NULL AND JSON_LENGTH(p.weekly_schedule) > 0
           THEN 1 ELSE 0 END AS profile_complete,
         CASE WHEN EXISTS (
           SELECT 1 FROM pharmacy_inventory_batches b
           WHERE b.pharmacy_id = p.id AND b.client_updated_at >= UTC_TIMESTAMP() - INTERVAL 30 DAY
         ) OR EXISTS (
           SELECT 1 FROM pharmacy_manual_medicine_batches mb
           WHERE mb.pharmacy_id = p.id AND mb.client_updated_at >= UTC_TIMESTAMP() - INTERVAL 30 DAY
         ) OR EXISTS (
           SELECT 1 FROM pharmacy_products pp
           WHERE pp.pharmacy_id = p.id AND pp.client_updated_at >= UTC_TIMESTAMP() - INTERVAL 30 DAY
         ) THEN 1 ELSE 0 END AS inventory_recent
       FROM pharmacies p WHERE p.id = ? LIMIT 1`,
      [req.params.phId]
    );
    if (!rows.length) return res.status(404).send('No se encontró la farmacia.');
    const pharmacy = rows[0];
    const eligible = Number(pharmacy.verified) === 1 && ['activa', 'aprobada'].includes(String(pharmacy.estado || '').toLowerCase()) &&
      Number(pharmacy.medicine_count) >= 10 && Number(pharmacy.medicine_category_count) >= 3 &&
      Number(pharmacy.product_count) >= 5 && Number(pharmacy.has_whatsapp) === 1 &&
      Number(pharmacy.profile_complete) === 1 && Number(pharmacy.inventory_recent) === 1;
    if (!eligible) return res.status(409).send('El distintivo requiere cumplir todos los criterios de verificación, catálogo y perfil.');

    const pdf = await createPharmacyBadgePdf(pharmacy);
    const filename = `farmaguinea-destacada-${String(pharmacy.id).replace(/[^a-zA-Z0-9_-]/g, '')}.pdf`;
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    return res.send(pdf);
  } catch (error) { next(error); }
});

app.get('/selema/cambiar-clave', (req, res) => {
  if (!(req.currentUser && req.currentUser.rol === 'admin')) return res.redirect('/selema');
  res.render('admin/cambiar-clave', { title: 'Cambiar contraseña · Admin', error: null, forced: !!req.currentUser.must_change_password });
});

app.post('/selema/cambiar-clave', requireAdminCsrf, async (req, res, next) => {
  try {
    if (!(req.currentUser && req.currentUser.rol === 'admin')) return res.redirect('/selema');
    const actual = req.body.actual || '';
    const nueva = req.body.nueva || '';
    const confirmar = req.body.confirmar || '';
    const forced = !!req.currentUser.must_change_password;
    const fail = (msg) => res.status(400).render('admin/cambiar-clave', { title: 'Cambiar contraseña · Admin', error: msg, forced });
    if (!await auth.verifyPassword(actual, req.currentUser.password_hash)) return fail('La contraseña actual no es correcta.');
    if (!passwordRecovery.validPassword(nueva)) return fail('La nueva contraseña debe tener al menos 8 caracteres y un máximo de 72 bytes.');
    if (nueva !== confirmar) return fail('Las contraseñas no coinciden.');
    const hash = await auth.hashPassword(nueva);
    const result = await query('UPDATE pharmacy_users SET password_hash=?, must_change_password=0, session_version=session_version+1 WHERE id=? AND password_hash=?', [hash, req.currentUser.id, req.currentUser.password_hash]);
    if (!result.affectedRows) return fail('La contraseña ha cambiado. Inicia sesión de nuevo.');
    req.session.authVersion = Number(req.currentUser.session_version || 0) + 1;
    res.redirect('/selema?ok=1');
  } catch (e) { next(e); }
});

app.get('/selema', async (req, res, next) => {
  try {
    if (!req.currentUser || req.currentUser.rol !== 'admin') {
      const token = crypto.randomBytes(32).toString('hex');
      req.session.adminLoginToken = token;
      return res.render('admin/login', { title: 'Acceso administración · FarmaGuinea', error: null, loginToken: token });
    }
    if (req.currentUser.must_change_password) return res.redirect('/selema/cambiar-clave');
    const [counts, recent, countryHeader] = await Promise.all([
      query(`SELECT
        (SELECT COUNT(*) FROM pharmacy_users WHERE rol='farmacia' AND estado='pendiente') AS pending_accounts,
        (SELECT COUNT(*) FROM pharmacies WHERE license_doc IS NOT NULL AND license_doc <> '' AND license_review_status='pending') AS pending_documents,
        (SELECT COUNT(*) FROM pharmacy_users u JOIN pharmacies p ON p.id=u.pharmacy_id WHERE u.rol='farmacia' AND u.estado='activa' AND p.admin_deactivated_at IS NULL AND p.estado IN ('activa','aprobada','verificada','listada')) AS active_pharmacies,
        (SELECT COUNT(*) FROM pharmacies) AS total_pharmacies,
        (SELECT COUNT(*) FROM pharmacy_users WHERE rol='farmacia' AND estado='rechazada') AS rejected_accounts`),
      query(`SELECT l.action, l.from_status, l.to_status, l.note, l.created_at,
                    p.name AS pharmacy_name, u.nombre AS admin_name
             FROM admin_action_log l LEFT JOIN pharmacies p ON p.id=l.pharmacy_id
             LEFT JOIN pharmacy_users u ON u.id=l.admin_user_id
             ORDER BY l.created_at DESC LIMIT 8`),
      query(`SELECT COALESCE(SUM(event_count),0) AS missing
             FROM analytics_daily WHERE event_name='page_view_country_header_missing'
             AND event_date >= UTC_DATE() - INTERVAL 29 DAY`),
    ]);
    res.render('admin/index', {
      title: 'Resumen · Administración', activeAdmin: 'overview',
      stats: counts[0], recentActions: recent, missingCountryHeaders: Number(countryHeader[0].missing) || 0,
      flash: req.query.ok || null,
    });
  } catch (error) { next(error); }
});

app.get('/selema/farmacias', requireAdminArea, async (req, res, next) => {
  try {
    const [farmacias, cities] = await Promise.all([
      query(`SELECT p.id, p.name, p.tipo_establecimiento, p.owner_name, p.legal_representative,
                    p.city, p.address, p.street, p.reference_point, p.latitude, p.longitude,
                    p.phone, p.whatsapp, p.email, p.license_number, p.license_doc,
                    p.license_review_status, p.license_reviewed_at, p.license_review_note,
                    p.estado, p.verified, p.admin_previous_estado, p.admin_deactivated_at, p.created_date,
                    (SELECT u.id FROM pharmacy_users u WHERE u.pharmacy_id=p.id AND u.rol='farmacia' ORDER BY u.id LIMIT 1) AS account_id,
                    (SELECT u.nombre FROM pharmacy_users u WHERE u.pharmacy_id=p.id ORDER BY u.id LIMIT 1) AS account_name,
                    (SELECT u.email FROM pharmacy_users u WHERE u.pharmacy_id=p.id ORDER BY u.id LIMIT 1) AS account_email,
                    (SELECT u.telefono FROM pharmacy_users u WHERE u.pharmacy_id=p.id ORDER BY u.id LIMIT 1) AS account_phone,
                    (SELECT u.estado FROM pharmacy_users u WHERE u.pharmacy_id=p.id ORDER BY u.id LIMIT 1) AS account_status,
                    (SELECT COUNT(*) FROM pharmacy_users u WHERE u.pharmacy_id=p.id AND u.rol='farmacia') AS account_count
             FROM pharmacies p
             ORDER BY CASE WHEN p.estado='pendiente' THEN 0 ELSE 1 END, p.name`),
      getCities(),
    ]);
    const auditEntries = await query(`SELECT l.pharmacy_id, l.action, l.from_status, l.to_status, l.note, l.created_at, u.nombre AS admin_name
      FROM admin_action_log l LEFT JOIN pharmacy_users u ON u.id=l.admin_user_id ORDER BY l.created_at DESC LIMIT 300`);
    const auditByPharmacy = Object.create(null);
    for (const entry of auditEntries) {
      const key = String(entry.pharmacy_id || '');
      if (!auditByPharmacy[key]) auditByPharmacy[key] = [];
      if (auditByPharmacy[key].length < 5) auditByPharmacy[key].push(entry);
    }
    res.render('admin/farmacias', {
      title: 'Farmacias · Administración', activeAdmin: 'pharmacies', farmacias: farmacias.map(resolvePharmacyLocation), cities, auditByPharmacy,
      flash: req.query.ok || null,
    });
  } catch (error) { next(error); }
});

app.get('/selema/configuracion', requireAdminArea, async (req, res, next) => {
  try {
    const pharmaciesForPushTest = await query(
      `SELECT p.id, p.name, COUNT(s.id) AS follower_count
       FROM pharmacies p LEFT JOIN pharmacy_push_subscriptions s ON s.pharmacy_id=p.id
       WHERE ${publicPharmacyWhere('p')} GROUP BY p.id,p.name ORDER BY p.name`
    );
    const pushTestToken = crypto.randomBytes(32).toString('hex');
    req.session.adminPushTestToken = pushTestToken;
    const pushTestResult = req.session.adminPushTestResult || null;
    delete req.session.adminPushTestResult;
    res.render('admin/configuracion', {
      title: 'Configuración · Administración', activeAdmin: 'settings',
      pharmaciesForPushTest, pushTestToken, pushTestResult,
    });
  } catch (error) { next(error); }
});

app.post('/selema', async (req, res, next) => {
  try {
    const loginToken = req.session.adminLoginToken;
    req.session.adminLoginToken = null;
    if (!safeTokenEqual(loginToken, req.body && req.body._csrf)) return res.status(403).send('Recarga el formulario de acceso e inténtalo de nuevo.');
    if (demasiadosIntentos(req)) return renderAdminLogin(req, res, 429, 'Demasiados intentos. Espera unos minutos.');
    const email = (req.body.email || '').trim().toLowerCase();
    const password = req.body.password || '';
    if (!allowAdminPasswordAttempt(req.ip || 'unknown', email)) return renderAdminLogin(req, res, 429, 'Se alcanzó el límite de intentos para esta cuenta o dirección. Espera 15 minutos.');
    const user = await auth.findUserByEmail(email);
    const ok = user && user.rol === 'admin' && await auth.verifyPassword(password, user.password_hash);
    if (!ok) return renderAdminLogin(req, res, 401, 'Credenciales incorrectas.');
    if (user.estado === 'suspendida') return renderAdminLogin(req, res, 403, 'Cuenta suspendida.');
    if (user.estado && !['activa', 'aprobada'].includes(String(user.estado).toLowerCase())) return renderAdminLogin(req, res, 403, 'La cuenta no está activa.');
    await new Promise((resolve, reject) => req.session.regenerate((error) => error ? reject(error) : resolve()));
    const code = String(crypto.randomInt(0, 10000000)).padStart(7, '0');
    req.session.adminMfa = {
      userId: Number(user.id), email: user.email, authVersion: Number(user.session_version || 0),
      codeHash: crypto.createHmac('sha256', sessionSecret).update(code).digest('hex'),
      expiresAt: Date.now() + 10 * 60 * 1000, attempts: 0, sentAt: Date.now(),
      csrf: crypto.randomBytes(32).toString('hex'),
    };
    if (!await mail.sendAdminLoginCode(user, code)) {
      req.session.adminMfa = null;
      return renderAdminLogin(req, res, 503, 'No se pudo enviar el código al correo de administración. Inténtalo más tarde.');
    }
    return res.redirect('/selema/verificar');
  } catch (e) { next(e); }
});

app.get('/selema/verificar', (req, res) => {
  const challenge = req.session && req.session.adminMfa;
  if (!challenge || challenge.expiresAt <= Date.now()) {
    if (req.session) req.session.adminMfa = null;
    return res.redirect('/selema');
  }
  const email = String(challenge.email || '');
  const at = email.lastIndexOf('@');
  const masked = at > 1 ? `${email[0]}***${email.slice(at)}` : 'correo de administración';
  res.render('admin/verificar-codigo', { title: 'Verificación · Admin', error: null, email: masked, csrf: challenge.csrf });
});

app.post('/selema/verificar', async (req, res, next) => {
  try {
    const challenge = req.session && req.session.adminMfa;
    if (!challenge || challenge.expiresAt <= Date.now()) {
      if (req.session) req.session.adminMfa = null;
      return res.status(400).redirect('/selema');
    }
    if (!safeTokenEqual(challenge.csrf, req.body && req.body._csrf)) return res.status(403).send('Solicitud no válida. Vuelve al acceso de administración.');
    if (!allowAdminMfaAttempt(req.ip || 'unknown', challenge.email)) {
      req.session.adminMfa = null;
      return renderAdminLogin(req, res, 429, 'Se alcanzó el límite de códigos. Inicia sesión de nuevo más tarde.');
    }
    if (demasiadosIntentos(req) || challenge.attempts >= 5) {
      req.session.adminMfa = null;
      return renderAdminLogin(req, res, 429, 'Se alcanzó el límite de intentos. Inicia sesión de nuevo más tarde.');
    }
    const code = typeof req.body.code === 'string' ? req.body.code.trim() : '';
    const digest = crypto.createHmac('sha256', sessionSecret).update(code).digest('hex');
    challenge.attempts += 1;
    if (!/^\d{7}$/.test(code) || !safeTokenEqual(challenge.codeHash, digest)) {
      const email = String(challenge.email || '');
      const at = email.lastIndexOf('@');
      return res.status(401).render('admin/verificar-codigo', { title: 'Verificación · Admin', error: 'El código no es correcto. Revisa el correo e inténtalo otra vez.', email: at > 1 ? `${email[0]}***${email.slice(at)}` : 'correo de administración', csrf: challenge.csrf });
    }
    const user = await auth.findUserByEmail(challenge.email);
    if (!user || user.rol !== 'admin' || (user.estado && !['activa', 'aprobada'].includes(String(user.estado).toLowerCase())) || Number(user.session_version || 0) !== challenge.authVersion) {
      req.session.adminMfa = null;
      return renderAdminLogin(req, res, 403, 'La cuenta cambió o no está activa. Inicia sesión de nuevo.');
    }
    await new Promise((resolve, reject) => req.session.regenerate((error) => error ? reject(error) : resolve()));
    req.session.userId = user.id;
    req.session.authVersion = Number(user.session_version || 0);
    await auth.touchLastLogin(user.id);
    return res.redirect('/selema');
  } catch (error) { next(error); }
});

app.post('/selema/notificaciones/test', requireAdminArea, requireAdminCsrf, async (req, res, next) => {
  try {
    const expectedToken = req.session.adminPushTestToken;
    const submittedToken = req.body.push_test_token;
    req.session.adminPushTestToken = null;
    if (
      typeof expectedToken !== 'string' ||
      typeof submittedToken !== 'string' ||
      !/^[a-f0-9]{64}$/.test(expectedToken) ||
      !/^[a-f0-9]{64}$/.test(submittedToken) ||
      !crypto.timingSafeEqual(Buffer.from(expectedToken, 'hex'), Buffer.from(submittedToken, 'hex'))
    ) {
      return res.status(403).send('Solicitud de prueba no válida.');
    }

    const now = Date.now();
    if (req.session.lastPushTestAt && now - req.session.lastPushTestAt < 60000) {
      req.session.adminPushTestResult = { status: 'rate-limited' };
      return res.redirect('/selema/configuracion');
    }
    req.session.lastPushTestAt = now;

    const pharmacyId = typeof req.body.pharmacy_id === 'string' ? req.body.pharmacy_id.trim() : '';
    const result = await push.notifyTest(query, pharmacyId);
    const status = !result.pharmacyFound
      ? 'not-found'
      : result.subscriberCount === 0
        ? 'no-subscribers'
        : result.sent === 0
          ? 'failed'
          : result.failed > 0
            ? 'partial'
            : 'sent';
    req.session.adminPushTestResult = {
      status,
      pharmacyName: result.pharmacyName,
      subscriberCount: result.subscriberCount,
      sent: result.sent,
      failed: result.failed,
    };
    return res.redirect('/selema/configuracion');
  } catch (e) { next(e); }
});

app.post('/selema/salir', requireAdminCsrf, (req, res) => { req.session.destroy(() => res.redirect('/selema')); });

// Ver el documento de autorización (solo admin)
app.get('/selema/doc/:phId', requireAdminArea, async (req, res, next) => {
  try {
    const rows = await query('SELECT license_doc FROM pharmacies WHERE id = ?', [req.params.phId]);
    if (!rows.length || !rows[0].license_doc) return res.status(404).send('Sin documento');
    const fileName = path.basename(rows[0].license_doc);
    const ext = path.extname(fileName).toLowerCase();
    const contentType = LICENSE_DOCUMENT_MIME[ext];
    if (!contentType) return res.status(415).send('Formato de documento no admitido');
    res.set('Content-Type', contentType);
    res.set('Content-Disposition', `inline; filename="permiso-sanidad${ext}"`);
    res.set('Cache-Control', 'private, no-store');
    return res.sendFile(path.join(UPLOAD_DIR, fileName));
  } catch (e) { next(e); }
});

app.post('/selema/farmacias/:phId/verificar-permiso', requireAdminArea, requireAdminCsrf, async (req, res, next) => {
  try {
    const rows = await query('SELECT license_number, license_doc, license_review_status FROM pharmacies WHERE id=? LIMIT 1', [req.params.phId]);
    if (!rows.length || !rows[0].license_number || !rows[0].license_doc) return res.redirect('/selema/farmacias?ok=permiso-incompleto');
    const note = String(req.body.admin_note || '').trim().slice(0, 500);
    await query(
      `UPDATE pharmacies SET license_review_status='approved', license_reviewed_by=?,
         license_reviewed_at=NOW(), license_review_note=? WHERE id=? AND license_doc IS NOT NULL AND license_number IS NOT NULL`,
      [Number(req.currentUser.id), note || null, req.params.phId]
    );
    await recordAdminAction(req, req.params.phId, 'license_approved', rows[0].license_review_status, 'approved', note);
    return res.redirect('/selema/farmacias?ok=permiso-verificado');
  } catch (error) { next(error); }
});

app.post('/selema/farmacias/:phId/desactivar', requireAdminArea, requireAdminCsrf, async (req, res, next) => {
  try {
    const current = await query('SELECT estado FROM pharmacies WHERE id=? LIMIT 1', [req.params.phId]);
    await query(
      "UPDATE pharmacies SET admin_previous_estado = estado, estado = 'desactivada', admin_deactivated_at = NOW() WHERE id = ? AND COALESCE(estado, '') <> 'desactivada' AND admin_deactivated_at IS NULL",
      [req.params.phId]
    );
    if (current.length) await recordAdminAction(req, req.params.phId, 'pharmacy_disabled', current[0].estado, 'desactivada', req.body.admin_note);
    return res.redirect('/selema/farmacias?ok=farmacia-desactivada');
  } catch (error) { return next(error); }
});

app.post('/selema/farmacias/desactivar-todas', requireAdminArea, requireAdminCsrf, async (req, res, next) => {
  try {
    const affected = await query("SELECT id, estado FROM pharmacies WHERE COALESCE(estado, '') <> 'desactivada' AND admin_deactivated_at IS NULL");
    await query(
      "UPDATE pharmacies SET admin_previous_estado = estado, estado = 'desactivada', admin_deactivated_at = NOW() WHERE COALESCE(estado, '') <> 'desactivada' AND admin_deactivated_at IS NULL"
    );
    for (const pharmacy of affected) await recordAdminAction(req, pharmacy.id, 'pharmacy_disabled', pharmacy.estado, 'desactivada', req.body.admin_note);
    return res.redirect('/selema/farmacias?ok=todas-desactivadas');
  } catch (error) { return next(error); }
});

app.post('/selema/farmacias/:phId/reactivar', requireAdminArea, requireAdminCsrf, async (req, res, next) => {
  try {
    const current = await query('SELECT estado FROM pharmacies WHERE id=? LIMIT 1', [req.params.phId]);
    await query(
      "UPDATE pharmacies SET estado = COALESCE(NULLIF(admin_previous_estado, ''), CASE WHEN verified = 1 THEN 'activa' ELSE 'pendiente' END), admin_previous_estado = NULL, admin_deactivated_at = NULL WHERE id = ? AND estado = 'desactivada' AND admin_deactivated_at IS NOT NULL",
      [req.params.phId]
    );
    if (current.length) await recordAdminAction(req, req.params.phId, 'pharmacy_reenabled', current[0].estado, 'reactivada', req.body.admin_note);
    return res.redirect('/selema/farmacias?ok=farmacia-reactivada');
  } catch (error) { return next(error); }
});

app.post('/selema/usuarios/:id/activar', requireAdminArea, requireAdminCsrf, async (req, res, next) => {
  try {
    const u = await query(
      `SELECT u.*, p.license_number, p.license_doc, p.license_review_status, p.admin_deactivated_at FROM pharmacy_users u
       LEFT JOIN pharmacies p ON p.id = u.pharmacy_id
       WHERE u.id = ? AND u.rol = 'farmacia' AND u.estado IN ('pendiente','rechazada') LIMIT 1`,
      [req.params.id]
    );
    if (u.length) {
      if (u[0].admin_deactivated_at) return res.redirect('/selema/farmacias?ok=farmacia-desactivada');
      if (!u[0].license_number || !u[0].license_doc || u[0].license_review_status !== 'approved') return res.redirect('/selema/farmacias?ok=permiso-pendiente');
      const previousStatus = u[0].estado;
      await query("UPDATE pharmacy_users SET estado='activa', session_version=CASE WHEN estado='rechazada' THEN session_version+1 ELSE session_version END WHERE id = ?", [u[0].id]);
      let ph = null;
      if (u[0].pharmacy_id) {
        await query("UPDATE pharmacies SET estado='activa', verified=1 WHERE id = ?", [u[0].pharmacy_id]);
        await recordAdminAction(req, u[0].pharmacy_id, 'pharmacy_approved', previousStatus, 'activa', req.body.admin_note);
        ph = (await query('SELECT name FROM pharmacies WHERE id = ?', [u[0].pharmacy_id]))[0] || null;
      }
      // Aviso a la farmacia de que ha sido aprobada (no bloquea)
      mail.notifyPharmacyApproved(u[0], ph).catch(() => {});
    }
    res.redirect('/selema/farmacias?ok=aprobada');
  } catch (e) { next(e); }
});

app.post('/selema/usuarios/:id/suspender', requireAdminArea, requireAdminCsrf, async (req, res, next) => {
  try {
    const rows = await query("SELECT id, pharmacy_id, estado FROM pharmacy_users WHERE id=? AND rol='farmacia' AND estado='activa' LIMIT 1", [req.params.id]);
    await query("UPDATE pharmacy_users SET estado='suspendida', session_version=session_version+1 WHERE id = ? AND rol = 'farmacia' AND estado = 'activa'", [req.params.id]);
    if (rows.length) await recordAdminAction(req, rows[0].pharmacy_id, 'account_suspended', rows[0].estado, 'suspendida', req.body.admin_note);
    res.redirect('/selema/farmacias?ok=suspendida');
  } catch (e) { next(e); }
});

app.post('/selema/usuarios/:id/reactivar', requireAdminArea, requireAdminCsrf, async (req, res, next) => {
  try {
    const rows = await query("SELECT id, pharmacy_id, estado FROM pharmacy_users WHERE id=? AND rol='farmacia' AND estado='suspendida' LIMIT 1", [req.params.id]);
    await query("UPDATE pharmacy_users SET estado='activa', session_version=session_version+1 WHERE id = ? AND rol = 'farmacia' AND estado = 'suspendida'", [req.params.id]);
    if (rows.length) await recordAdminAction(req, rows[0].pharmacy_id, 'account_reenabled', rows[0].estado, 'activa', req.body.admin_note);
    res.redirect('/selema/farmacias?ok=reactivada');
  } catch (e) { next(e); }
});

app.post('/selema/usuarios/:id/rechazar', requireAdminArea, requireAdminCsrf, async (req, res, next) => {
  try {
    const users = await query("SELECT id, pharmacy_id FROM pharmacy_users WHERE id = ? AND rol = 'farmacia' AND estado = 'pendiente' LIMIT 1", [req.params.id]);
    if (users.length) {
      const user = users[0];
      const before = (await query('SELECT estado FROM pharmacy_users WHERE id=? LIMIT 1', [user.id]))[0];
      await query("UPDATE pharmacy_users SET estado='rechazada', session_version=session_version+1 WHERE id = ? AND estado='pendiente'", [user.id]);
      if (user.pharmacy_id) {
        await query(
          `UPDATE pharmacies SET estado='rechazada', verified=0 WHERE id = ?
           AND admin_deactivated_at IS NULL
           AND NOT EXISTS (SELECT 1 FROM pharmacy_users active_user WHERE active_user.pharmacy_id = pharmacies.id AND active_user.rol = 'farmacia' AND active_user.estado = 'activa')`,
          [user.pharmacy_id]
        );
      }
      await recordAdminAction(req, user.pharmacy_id, 'application_rejected', before && before.estado, 'rechazada', req.body.admin_note);
    }
    return res.redirect('/selema/farmacias?ok=rechazada');
  } catch (error) { next(error); }
});

app.post('/selema/usuarios/:id/reabrir', requireAdminArea, requireAdminCsrf, async (req, res, next) => {
  try {
    const users = await query("SELECT id, pharmacy_id FROM pharmacy_users WHERE id = ? AND rol = 'farmacia' AND estado = 'rechazada' LIMIT 1", [req.params.id]);
    if (users.length) {
      const before = (await query('SELECT estado FROM pharmacy_users WHERE id=? LIMIT 1', [users[0].id]))[0];
      await query("UPDATE pharmacy_users SET estado='pendiente', session_version=session_version+1 WHERE id = ?", [users[0].id]);
      if (users[0].pharmacy_id) {
        await query(
          `UPDATE pharmacies SET estado='pendiente', verified=0 WHERE id = ?
           AND admin_deactivated_at IS NULL
           AND NOT EXISTS (SELECT 1 FROM pharmacy_users active_user WHERE active_user.pharmacy_id = pharmacies.id AND active_user.rol = 'farmacia' AND active_user.estado = 'activa')`,
          [users[0].pharmacy_id]
        );
      }
      await recordAdminAction(req, users[0].pharmacy_id, 'application_reopened', before && before.estado, 'pendiente', req.body.admin_note);
    }
    return res.redirect('/selema/farmacias?ok=reabierta');
  } catch (error) { next(error); }
});

// ---------- Cuenta / listas (público) ----------
app.get('/cuenta', (req, res) => res.render('cuenta', { title: 'Cuenta · FarmaGuinea', active: 'cuenta' }));
app.get('/mis-listas', (req, res) => res.redirect('/'));

app.get('/publica', (req, res) => {
  res.render('publica', { title: 'Acceso de farmacias · FarmaGuinea', active: 'farmacias' });
});

app.get('/privacidad', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.render('privacidad', { title: 'Política de privacidad · FarmaGuinea' });
});

app.get('/terminos', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.render('terminos', { title: 'Términos de uso · FarmaGuinea' });
});

// ---------- API JSON (opcional) ----------
app.get('/api/offline-catalog', async (req, res, next) => {
  try {
    const [searchData, pharmacies, cities, availability, offers] = await Promise.all([
      getPublicSearchData(),
      query(`SELECT p.id, p.name, p.city, p.street, p.address, p.reference_point, p.estado,
                    weekly_schedule, duty_shifts, is_24h,
                    p.latitude AS latitude,
                    p.longitude AS longitude
             FROM pharmacies p WHERE ${publicPharmacyWhere('p')} AND p.estado <> 'demo' ORDER BY p.name`).then((rows) => hydrate('pharmacies', rows)),
      query('SELECT name, lat, lon FROM cities ORDER BY orden'),
      query(`SELECT i.medicine_id, i.farmacia_id, i.is_available, i.is_demo, i.precio_xaf, i.unidad_precio
             FROM pharmacy_public_inventory i JOIN pharmacies p ON p.id = i.farmacia_id
             WHERE i.is_demo = 0 AND ${publicPharmacyWhere('p')} AND p.estado <> 'demo' ORDER BY i.farmacia_id, i.medicine_id`),
      availableServices(),
    ]);
    const { searchMedications, symptoms } = searchData;
    res.json({
      updatedAt: new Date().toISOString(),
      cities: cities.map((city) => ({ name: city.name, lat: city.lat, lon: city.lon })),
      pharmacies: pharmacies.map((p) => {
        const status = oh.pharmacyStatus(p);
        return {
          id: p.id, name: p.name, city: p.city, street: p.street, address: p.address,
          reference_point: p.reference_point, estado: p.estado,
          latitude: p.latitude, longitude: p.longitude, locationSource:p.locationSource,
          schedule: status.simulated ? null : oh.formatWeekly(oh.resolveSchedule(p)),
          is_24h: status.simulated ? 0 : p.is_24h,
          onDuty: !status.simulated && Boolean(status.onDuty),
          openingStatus: status.simulated ? null : {
            status: status.status,
            label: status.label,
            detail: status.detail,
            onDuty: Boolean(status.onDuty),
          },
        };
      }),
      medications: searchMedications.map((m) => ({
        id: m.id, nombre_comercial: m.nombre_comercial, principio_activo: m.principio_activo,
        sinonimos: m.sinonimos, concentracion: m.concentracion, forma: m.forma,
        presentacion: m.presentacion, categoria: m.categoria,
        laboratorio: m.laboratorio, requiere_receta: m.requiere_receta, excluir_de_busqueda_por_sintoma: m.excluir_de_busqueda_por_sintoma,
        activo: m.activo, is_product: m.is_product, nota_ficha: m.nota_ficha,
      })),
      services: searchData.services.map(({id,nombre,sinonimos}) => ({id,nombre,sinonimos})),
      offers: offers.map(({servicio_id,farmacia_id,precio_xaf,horario}) => ({servicio_id,farmacia_id,precio_xaf,horario})),
      symptoms: symptoms.map((s) => ({
        nombre: s.nombre, sinonimos: s.sinonimos, principios: s.principios, aviso: s.aviso, activo: s.activo,
      })),
      // Solo disponibilidad y precio público. No se envían cantidades ni datos de cuenta.
      availability: availability.map((row) => ({
        medicine_id: row.medicine_id, farmacia_id: row.farmacia_id,
        is_available: Number(row.is_available) === 1 ? 1 : 0,
        precio_xaf: row.precio_xaf == null ? null : Number(row.precio_xaf),
        unidad_precio: row.unidad_precio || null,
      })),
    });
  } catch (error) { next(error); }
});


app.get('/api/push/vapid-public-key', (req, res, next) => {
  if (!push.isVapidConfigured()) {
    return res.status(503).json({ error: 'Los avisos aún no están disponibles. Prueba más tarde.' });
  }
  try {
    const config = push.vapidConfig();
    res.json({ publicKey: config.publicKey });
  } catch (error) {
    console.error('Invalid VAPID configuration', { message: error.message });
    res.status(503).json({ error: 'Las notificaciones push no están configuradas correctamente.' });
  }
});
app.post('/api/farmacias/:id/seguir/estado', async (req, res, next) => {
  try {
    const endpoint = req.body && req.body.endpoint;
    if (!push.isTrustedEndpoint(endpoint)) {
      return res.status(400).json({ error: 'La suscripción del navegador no es válida.' });
    }
    const id = push.subscriptionId(req.params.id, endpoint);
    const rows = await query(
      `SELECT s.id FROM pharmacy_push_subscriptions s
       JOIN pharmacies p ON p.id = s.pharmacy_id
       WHERE s.id = ? AND s.pharmacy_id = ? AND ${publicPharmacyWhere('p')}`,
      [id, req.params.id]
    );
    res.json({ following: rows.length > 0 });
  } catch (error) { next(error); }
});
app.post('/api/farmacias/:id/inventario-suscrito', async (req, res, next) => {
  try {
    const endpoint = req.body && req.body.endpoint;
    if (!push.isTrustedEndpoint(endpoint)) {
      return res.status(403).json({ error: 'Activa los avisos de esta farmacia para consultar su lista.' });
    }
    const id = push.subscriptionId(req.params.id, endpoint);
    const subscriptions = await query(
      `SELECT s.id FROM pharmacy_push_subscriptions s
       JOIN pharmacies p ON p.id = s.pharmacy_id
       WHERE s.id = ? AND s.pharmacy_id = ? AND ${publicPharmacyWhere('p')}`,
      [id, req.params.id]
    );
    if (!subscriptions.length) {
      return res.status(403).json({ error: 'Activa los avisos de esta farmacia para consultar su lista.' });
    }
    const medicines = hydrate('medications', await query(
      `SELECT m.id AS medicine_id, m.nombre_comercial, m.concentracion,
              m.principio_activo, m.forma,
              EXISTS(SELECT 1 FROM pharmacy_products pp WHERE pp.catalog_id = m.id) AS is_product,
              ps.is_demo, ps.precio_xaf, ps.unidad_precio, ps.is_available
       FROM pharmacy_public_inventory ps
       JOIN medications m ON m.id = ps.medicine_id
       WHERE ps.farmacia_id = ? AND m.activo = 1
       ORDER BY m.nombre_comercial`,
      [req.params.id]
    ));
    res.json({ medicines });
  } catch (error) { next(error); }
});
app.post('/api/farmacias/:id/seguir', async (req, res, next) => {
  try {
    const subscription = push.normalizeSubscription(req.body && req.body.subscription);
    if (!subscription) {
      return res.status(400).json({ error: 'La suscripción del navegador no es válida.' });
    }
    const pharmacies = await query(
      `SELECT p.id FROM pharmacies p WHERE p.id = ? AND ${publicPharmacyWhere('p')}`,
      [req.params.id]
    );
    if (!pharmacies.length) return res.status(404).json({ error: 'No se encontró la farmacia.' });
    const id = push.subscriptionId(req.params.id, subscription.endpoint);
    await query(
      `INSERT INTO pharmacy_push_subscriptions (id, pharmacy_id, endpoint, p256dh, auth)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE endpoint = VALUES(endpoint), p256dh = VALUES(p256dh), auth = VALUES(auth)`,
      [id, req.params.id, subscription.endpoint, subscription.p256dh, subscription.auth]
    );
    res.status(201).json({ following: true });
  } catch (error) { next(error); }
});
app.delete('/api/farmacias/:id/seguir', async (req, res, next) => {
  try {
    const endpoint = req.body && req.body.endpoint;
    if (!push.isTrustedEndpoint(endpoint)) {
      return res.status(400).json({ error: 'La suscripción del navegador no es válida.' });
    }
    const id = push.subscriptionId(req.params.id, endpoint);
    await query('DELETE FROM pharmacy_push_subscriptions WHERE id = ? AND pharmacy_id = ?', [id, req.params.id]);
    res.json({ following: false });
  } catch (error) { next(error); }
});
app.get('/api/medicamentos', async (req, res, next) => {
  try {
    const meds = await getMedications();
    const q = (req.query.q || '').trim();
    res.json(q ? search.searchMedications(meds, q) : meds);
  } catch (e) { next(e); }
});
app.get('/api/farmacias', async (req, res, next) => {
  try {
    const phs = await getPharmacies((req.query.city || '').trim() || null);
    res.json(phs.map((p) => ({ ...p, is_demo: p.estado === 'demo', estado: oh.pharmacyStatus(p) })));
  } catch (e) { next(e); }
});
// Sugerencias para la búsqueda predictiva (medicamentos + síntomas + servicios)
app.get('/api/sugerencias', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim().slice(0, 120);
    const nq = search.normalize(q);
    if (nq.length < 2) return res.json([]);
    const { searchMedications, symptoms: syms, services: servs } = await getPublicSearchData();
    const out = [];

    search.searchMedicationSuggestions(searchMedications, q).forEach((m) => {
      const details = Number(m.is_product) === 1 ? ['Producto'] : [m.concentracion, search.asArray(m.principio_activo)[0] || ''];
      if (m.laboratorio && search.normalize(m.laboratorio).includes(nq)) details.push('Laboratorio: ' + m.laboratorio.slice(0, 100));
      const sub = details.filter(Boolean).join(' · ');
      out.push({ tipo: Number(m.is_product) === 1 ? 'producto' : 'medicamento', label: m.nombre_comercial, sub, href: `/medicamentos/${m.id}` });
    });

    let ns = 0;
    for (const s of syms) {
      if (ns >= 3) break;
      const hit = search.normalize(s.nombre).includes(nq) || search.asArray(s.sinonimos).some((x) => search.normalize(x).includes(nq));
      if (hit) { out.push({ tipo: 'sintoma', label: s.nombre, sub: 'Síntoma', href: `/?sintoma=${encodeURIComponent(s.nombre)}` }); ns++; }
    }

    let nv = 0;
    for (const v of servs) {
      if (nv >= 3) break;
      const hit = search.normalize(v.nombre).includes(nq) || search.asArray(v.sinonimos).some((x) => search.normalize(x).includes(nq));
      if (hit) { out.push({ tipo: 'servicio', label: v.nombre, sub: 'Servicio', href: '/servicios?id=' + encodeURIComponent(v.id) }); nv++; }
    }

    res.json(out.slice(0, 10));
  } catch (e) { next(e); }
});

app.get('/api/health', (req, res) => res.json({ ok: true, ts: new Date().toISOString() }));

// ---------- Redirecciones con registro de clic (estadísticas) ----------
app.get('/r/:phId/whatsapp', async (req, res, next) => {
  try {
    const rows = await query(
      `SELECT p.whatsapp, p.phone FROM pharmacies p WHERE p.id = ? AND ${publicPharmacyWhere('p')}`,
      [req.params.phId]
    );
    if (!rows.length) return res.redirect('/');
    logEvent(req.params.phId, 'whatsapp');
    incrementAnalytics('pharmacy_contact', 'whatsapp').catch((error) => {
      console.error('[analytics] No se pudo registrar un contacto agregado:', error.message);
    });
    return res.redirect(waLink(rows[0].whatsapp || rows[0].phone) || '/');
  } catch (e) { next(e); }
});
app.get('/r/:phId/telefono', async (req, res, next) => {
  try {
    const rows = await query(
      `SELECT p.phone FROM pharmacies p WHERE p.id = ? AND ${publicPharmacyWhere('p')}`,
      [req.params.phId]
    );
    if (!rows.length || !rows[0].phone) return res.redirect('/');
    logEvent(req.params.phId, 'telefono');
    incrementAnalytics('pharmacy_contact', 'telefono').catch((error) => {
      console.error('[analytics] No se pudo registrar un contacto agregado:', error.message);
    });
    return res.redirect('tel:' + String(rows[0].phone).replace(/\s/g, ''));
  } catch (e) { next(e); }
});

// ---------- 404 y errores ----------
app.use((req, res) => res.status(404).render('404', { title: 'Página no encontrada' }));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).render('error', { title: 'Error', message: process.env.NODE_ENV === 'development' ? String(err && err.stack || err) : 'Error interno del servidor.' });
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`FarmaGuinea escuchando en el puerto ${port}`));

module.exports = app;
app.get('/sw.js', (req, res) => {
  res.set('Content-Type', 'application/javascript; charset=utf-8');
  res.set('Cache-Control', 'no-store');
  res.set('Service-Worker-Allowed', '/');
  res.send(SW_CODE);
});
