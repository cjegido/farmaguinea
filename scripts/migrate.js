'use strict';

// Ejecuta en orden todos los archivos .sql de db/migrations/.
// Lleva registro en la tabla `schema_migrations` para no repetir.
//   node scripts/migrate.js
// Requiere las variables DB_* en .env

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

async function run() {
  const dir = path.join(__dirname, '..', 'db', 'migrations');
  if (!fs.existsSync(dir)) { console.log('No hay carpeta de migraciones.'); return; }
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();

  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    multipleStatements: true,
    charset: 'utf8mb4',
    ...(process.env.DB_SOCKET ? { socketPath: process.env.DB_SOCKET } : {}),
  });

  await conn.query(
    'CREATE TABLE IF NOT EXISTS schema_migrations (name VARCHAR(190) PRIMARY KEY, applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP) ENGINE=InnoDB'
  );
  const [done] = await conn.query('SELECT name FROM schema_migrations');
  const applied = new Set(done.map((r) => r.name));

  let n = 0;
  for (const file of files) {
    if (applied.has(file)) { console.log(`· ya aplicada: ${file}`); continue; }
    const sql = fs.readFileSync(path.join(dir, file), 'utf8');
    console.log(`→ aplicando: ${file}`);
    await conn.query(sql);
    await conn.query('INSERT INTO schema_migrations (name) VALUES (?)', [file]);
    n++;
  }
  console.log(n ? `Listo. ${n} migración(es) aplicada(s).` : 'Nada nuevo que aplicar.');
  await conn.end();
}

run().catch((e) => { console.error('Error en migrate:', e.message); process.exit(1); });
