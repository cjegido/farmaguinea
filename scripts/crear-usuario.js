'use strict';

// Crea o actualiza un usuario de farmacia y lo deja ACTIVO (listo para entrar).
// Útil para pruebas mientras no existe el panel de administración.
//
//   node scripts/crear-usuario.js <email> <contraseña> "<nombre>" [--admin] [--pharmacy=<id>]
//
// Ejemplos:
//   node scripts/crear-usuario.js demo@farmaguinea.com Secreto123 "Farmacia Demo"
//   node scripts/crear-usuario.js admin@farmaguinea.com Secreto123 "Admin" --admin
//
// Requiere las variables DB_* en .env y haber ejecutado antes la migración.

require('dotenv').config();
const { query } = require('../src/db');
const auth = require('../src/auth');

async function run() {
  const [email, password, ...rest] = process.argv.slice(2);
  if (!email || !password) {
    console.error('Uso: node scripts/crear-usuario.js <email> <contraseña> "<nombre>" [--admin] [--pharmacy=<id>]');
    process.exit(1);
  }
  const flags = rest.filter((a) => a.startsWith('--'));
  const nombre = rest.filter((a) => !a.startsWith('--')).join(' ') || 'Usuario';
  const esAdmin = flags.includes('--admin');
  const rol = esAdmin ? 'admin' : 'farmacia';
  const phFlag = flags.find((f) => f.startsWith('--pharmacy='));
  let pharmacyId = phFlag ? phFlag.split('=')[1] : null;

  // Si es farmacia y no se indicó una, vincula a la primera existente (para pruebas).
  if (!esAdmin && !pharmacyId) {
    const ph = await query('SELECT id FROM pharmacies ORDER BY created_date LIMIT 1');
    pharmacyId = ph[0] ? ph[0].id : null;
  }

  const existing = await auth.findUserByEmail(email);
  const hash = await auth.hashPassword(password);

  // Las cuentas creadas por script usan contraseña provisional: exigir cambio al entrar.
  if (existing) {
    await query(
      "UPDATE pharmacy_users SET password_hash=?, nombre=?, rol=?, estado='activa', must_change_password=1, session_version=session_version+1, pharmacy_id=COALESCE(?, pharmacy_id) WHERE id=?",
      [hash, nombre, rol, pharmacyId, existing.id]
    );
    console.log(`Actualizado y ACTIVADO: ${email} (rol ${rol}) — deberá cambiar la contraseña al entrar.`);
  } else {
    await query(
      "INSERT INTO pharmacy_users (pharmacy_id, nombre, email, password_hash, rol, estado, must_change_password) VALUES (?, ?, ?, ?, ?, 'activa', 1)",
      [pharmacyId, nombre, String(email).trim().toLowerCase(), hash, rol]
    );
    console.log(`Creado y ACTIVADO: ${email} (rol ${rol}${pharmacyId ? ', farmacia ' + pharmacyId : ''}) — deberá cambiar la contraseña al entrar.`);
  }
  process.exit(0);
}

run().catch((e) => { console.error('Error:', e.message); process.exit(1); });
