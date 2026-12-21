'use strict';

// ============================================================
//  FarmaGuinea · Autenticación de farmacias
//  Hash de contraseñas (bcryptjs), middleware de sesión y acceso.
// ============================================================

const bcrypt = require('bcryptjs');
const { query } = require('./db');

const ROUNDS = 10;

async function hashPassword(plain) {
  return bcrypt.hash(String(plain), ROUNDS);
}

async function verifyPassword(plain, hash) {
  if (!hash) return false;
  try { return await bcrypt.compare(String(plain), hash); }
  catch { return false; }
}

async function findUserByEmail(email, queryFn = query) {
  const rows = await queryFn(
    'SELECT * FROM pharmacy_users WHERE email = ? LIMIT 1',
    [String(email || '').trim().toLowerCase()]
  );
  return rows[0] || null;
}

function normalizePhone(value) {
  const raw = String(value || '').trim();
  if (!raw || !/^\+?[\d\s().-]+$/.test(raw)) return null;
  const digits = raw.replace(/\D/g, '');
  let normalized;
  if (raw.startsWith('+')) normalized = `+${digits}`;
  else if (digits.startsWith('00')) normalized = `+${digits.slice(2)}`;
  else if (digits.startsWith('240')) normalized = `+${digits}`;
  else normalized = `+240${digits.replace(/^0+/, '')}`;
  if (!/^\+[1-9]\d{6,14}$/.test(normalized)) return null;
  return normalized;
}

async function findUserByPhone(phone, queryFn = query) {
  const normalized = normalizePhone(phone);
  if (!normalized) return null;
  const rows = await queryFn(
    "SELECT id, telefono FROM pharmacy_users WHERE telefono IS NOT NULL AND telefono <> ''"
  );
  const matches = rows.filter((row) => normalizePhone(row.telefono) === normalized);
  if (matches.length !== 1) return null;
  const users = await queryFn('SELECT * FROM pharmacy_users WHERE id = ? LIMIT 1', [matches[0].id]);
  return users[0] || null;
}

async function phoneExists(phone, excludeId = null, queryFn = query) {
  const normalized = normalizePhone(phone);
  if (!normalized) return false;
  const rows = await queryFn(
    "SELECT id, telefono FROM pharmacy_users WHERE telefono IS NOT NULL AND telefono <> ''"
  );
  return rows.some((row) =>
    (excludeId == null || String(row.id) !== String(excludeId)) &&
    normalizePhone(row.telefono) === normalized
  );
}

async function findUserByIdentifier(identifier, queryFn = query) {
  const value = String(identifier || '').trim();
  return value.includes('@')
    ? findUserByEmail(value, queryFn)
    : findUserByPhone(value, queryFn);
}

async function findUserById(id) {
  const rows = await query('SELECT * FROM pharmacy_users WHERE id = ? LIMIT 1', [id]);
  return rows[0] || null;
}

// Crea un usuario. estado por defecto 'pendiente' (lo aprueba un admin).
async function createUser({ nombre, email, password, telefono = null, pharmacy_id = null, rol = 'farmacia', estado = 'pendiente' }) {
  const hash = await hashPassword(password);
  const res = await query(
    `INSERT INTO pharmacy_users (pharmacy_id, nombre, email, password_hash, telefono, rol, estado)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [pharmacy_id, nombre, String(email).trim().toLowerCase(), hash, telefono, rol, estado]
  );
  return findUserById(res.insertId);
}

async function touchLastLogin(id) {
  await query('UPDATE pharmacy_users SET last_login = NOW() WHERE id = ?', [id]);
}

// Datos públicos del usuario para la vista (sin el hash).
function publicUser(u) {
  if (!u) return null;
  const { password_hash, ...safe } = u;
  return safe;
}

// Middleware: carga el usuario de la sesión en req.currentUser y res.locals.
function loadCurrentUser() {
  return async (req, res, next) => {
    res.locals.currentUser = null;
    req.currentUser = null;
    try {
      if (req.session && req.session.userId) {
        const u = await findUserById(req.session.userId);
        const sessionVersion = Number(req.session.authVersion || 0);
        if (u && !['suspendida', 'rechazada'].includes(u.estado) && sessionVersion === Number(u.session_version || 0)) {
          req.currentUser = u;
          res.locals.currentUser = publicUser(u);
        } else {
          // usuario borrado, suspendido o rechazado: limpiar sesión
          req.session.userId = null;
        }
      }
    } catch (e) { /* no bloquear la página por un fallo de sesión */ }
    next();
  };
}

// Middleware: exige sesión iniciada. Guarda el destino para volver tras login.
function requireAuth(req, res, next) {
  if (req.currentUser) return next();
  const back = encodeURIComponent(req.originalUrl || '/panel');
  return res.redirect(`/acceder?next=${back}`);
}

// Middleware: exige rol admin.
function requireAdmin(req, res, next) {
  if (req.currentUser && req.currentUser.rol === 'admin') return next();
  return res.status(403).render('error', { title: 'Acceso restringido', message: 'No tienes permiso para ver esta página.' });
}

module.exports = {
  hashPassword, verifyPassword, findUserByEmail, findUserById,
  findUserByPhone, findUserByIdentifier, phoneExists, normalizePhone,
  createUser, touchLastLogin, publicUser,
  loadCurrentUser, requireAuth, requireAdmin,
};
