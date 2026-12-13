'use strict';

// ============================================================
//  FarmaGuinea · servidor Node.js (Express) para cPanel/FastComet
//  Entrada de la aplicación (Application startup file en cPanel).
// ============================================================

require('dotenv').config();
const path = require('path');
const express = require('express');
const { query, parseJSON } = require('./src/db');
const oh = require('./src/openingHours');
const search = require('./src/search');

const app = express();
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// ---------- Versionado de estáticos (rompe la caché de Cloudflare/LiteSpeed) ----------
const fs = require('fs');
function assetV(rel) {
  try { return String(Math.floor(fs.statSync(path.join(__dirname, 'public', rel)).mtimeMs)); }
  catch { return String(Date.now()); }
}
app.locals.cssV = assetV('css/styles.css');
app.locals.jsV = assetV('js/app.js');

// ---------- Ayudas de acceso a datos ----------
const JSON_COLS = {
  medications: ['principio_activo', 'sinonimos'],
  pharmacies: ['weekly_schedule', 'duty_shifts'],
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
  return rows;
}

async function getMedications() {
  return hydrate('medications', await query('SELECT * FROM medications WHERE activo = 1 ORDER BY nombre_comercial'));
}
async function getSymptoms() {
  return hydrate('symptoms', await query('SELECT * FROM symptoms WHERE activo = 1 ORDER BY orden'));
}
async function getPharmacies(city) {
  const sql = city
    ? 'SELECT * FROM pharmacies WHERE city = ? ORDER BY name'
    : 'SELECT * FROM pharmacies ORDER BY name';
  return hydrate('pharmacies', await query(sql, city ? [city] : []));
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

// ---------- Rutas web ----------
app.get('/', async (req, res, next) => {
  try {
    const [cities, services, ailments, meds, phs] = await Promise.all([
      query('SELECT * FROM cities ORDER BY orden'),
      hydrate('services_catalog', await query('SELECT * FROM services_catalog WHERE activo = 1 ORDER BY orden')),
      hydrate('ailments', await query('SELECT * FROM ailments WHERE activo = 1 ORDER BY orden')),
      query('SELECT COUNT(*) AS n FROM medications WHERE activo = 1'),
      getPharmacies(),
    ]);
    res.render('home', {
      title: 'FarmaGuinea · Encuentra tus medicamentos en Guinea Ecuatorial',
      cities, services, ailments,
      stats: { pharmacies: phs.length, medications: meds[0].n, cities: cities.length },
      pharmacies: phs.map((p) => ({ ...p, estadoCalc: oh.pharmacyStatus(p) })),
    });
  } catch (e) { next(e); }
});

app.get('/medicamentos', async (req, res, next) => {
  try {
    const q = (req.query.q || '').trim();
    const sintoma = (req.query.sintoma || '').trim();
    const categoria = (req.query.categoria || '').trim();
    const meds = await getMedications();
    let resultados = [];
    let contexto = null;

    if (sintoma) {
      const syms = await getSymptoms();
      const s = search.matchSymptom(syms, sintoma);
      if (s) {
        resultados = search.medicationsForPrincipios(meds, s.principios);
        contexto = { tipo: 'sintoma', sintoma: s };
      }
    } else if (q) {
      resultados = search.searchMedications(meds, q);
      contexto = { tipo: 'texto', q };
    } else if (categoria) {
      resultados = meds.filter((m) => m.categoria === categoria);
      contexto = { tipo: 'categoria', categoria };
    } else {
      resultados = meds;
    }

    res.render('medicamentos', {
      title: 'Medicamentos · FarmaGuinea',
      q, sintoma, categoria, contexto, resultados,
      categorias: CATEGORIAS,
    });
  } catch (e) { next(e); }
});

app.get('/medicamentos/:id', async (req, res, next) => {
  try {
    const rows = hydrate('medications', await query('SELECT * FROM medications WHERE id = ?', [req.params.id]));
    if (!rows.length) return res.status(404).render('404', { title: 'No encontrado' });
    const med = rows[0];
    // Farmacias con stock de este medicamento (si hay datos de stock).
    const stock = await query(
      `SELECT ps.*, p.name, p.city, p.phone, p.whatsapp
       FROM pharmacy_stock ps JOIN pharmacies p ON p.id = ps.farmacia_id
       WHERE ps.medicine_id = ? AND (ps.disponible = 'si' OR ps.cantidad > 0)`,
      [req.params.id]
    );
    res.render('medicamento', {
      title: `${med.nombre_comercial} · FarmaGuinea`,
      med, stock, categorias: CATEGORIAS, waLink,
    });
  } catch (e) { next(e); }
});

app.get('/farmacias', async (req, res, next) => {
  try {
    const city = (req.query.city || '').trim();
    const [cities, phs] = await Promise.all([
      query('SELECT * FROM cities ORDER BY orden'),
      getPharmacies(city || null),
    ]);
    res.render('farmacias', {
      title: 'Farmacias · FarmaGuinea',
      city, cities,
      pharmacies: phs.map((p) => ({ ...p, estadoCalc: oh.pharmacyStatus(p), horario: oh.formatWeekly(oh.resolveSchedule(p)) })),
    });
  } catch (e) { next(e); }
});

app.get('/farmacias/:id', async (req, res, next) => {
  try {
    const rows = hydrate('pharmacies', await query('SELECT * FROM pharmacies WHERE id = ?', [req.params.id]));
    if (!rows.length) return res.status(404).render('404', { title: 'No encontrada' });
    const ph = rows[0];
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
      proximasGuardias: oh.upcomingDutyShifts(ph),
      servicios,
      waLink,
    });
  } catch (e) { next(e); }
});

app.get('/servicios', async (req, res, next) => {
  try {
    const servicios = hydrate('services_catalog', await query('SELECT * FROM services_catalog WHERE activo = 1 ORDER BY orden'));
    const porServicio = await query(
      `SELECT ps.servicio_id, p.id AS pid, p.name, p.city
       FROM pharmacy_services ps JOIN pharmacies p ON p.id = ps.farmacia_id
       WHERE ps.disponible = 'si'`
    );
    const mapa = {};
    for (const r of porServicio) (mapa[r.servicio_id] = mapa[r.servicio_id] || []).push(r);
    res.render('servicios', { title: 'Servicios · FarmaGuinea', servicios, mapa });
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

// ---------- Cuenta / listas / farmacias (desde cero) ----------
app.get('/acceder', (req, res) => res.render('acceder', { title: 'Iniciar sesión · FarmaGuinea' }));
app.post('/acceder', (req, res) => {
  // TODO: autenticación real (sesiones + bcrypt). De momento, placeholder.
  res.render('acceder', { title: 'Iniciar sesión · FarmaGuinea' });
});
app.get('/cuenta', (req, res) => res.render('cuenta', { title: 'Cuenta · FarmaGuinea' }));
app.get('/mis-listas', (req, res) => res.render('mis-listas', { title: 'Mis listas · FarmaGuinea' }));
app.get('/publica', async (req, res, next) => {
  try {
    const cities = await query('SELECT * FROM cities ORDER BY orden');
    res.render('publica', { title: 'Publica tu farmacia · FarmaGuinea', cities });
  } catch (e) { next(e); }
});
app.post('/publica', async (req, res, next) => {
  try {
    const cities = await query('SELECT * FROM cities ORDER BY orden');
    // TODO: guardar solicitud de alta de farmacia.
    res.render('publica', { title: 'Publica tu farmacia · FarmaGuinea', cities });
  } catch (e) { next(e); }
});

// ---------- API JSON (opcional) ----------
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
    res.json(phs.map((p) => ({ ...p, estado: oh.pharmacyStatus(p) })));
  } catch (e) { next(e); }
});
app.get('/api/health', (req, res) => res.json({ ok: true, ts: new Date().toISOString() }));

// ---------- 404 y errores ----------
app.use((req, res) => res.status(404).render('404', { title: 'Página no encontrada' }));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).render('error', { title: 'Error', message: process.env.NODE_ENV === 'production' ? 'Error interno del servidor.' : String(err && err.stack || err) });
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`FarmaGuinea escuchando en el puerto ${port}`));

module.exports = app;
