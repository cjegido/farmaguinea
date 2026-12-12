'use strict';

// Crea las tablas e inserta los datos ejecutando db/schema.sql y db/seed.sql.
// Alternativa a importarlos a mano en phpMyAdmin.
//   node scripts/setup-db.js
// Requiere las variables DB_* en .env

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

async function run() {
  const schema = fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8');
  const seed = fs.readFileSync(path.join(__dirname, '..', 'db', 'seed.sql'), 'utf8');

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

  console.log('Creando tablas...');
  await conn.query(schema);
  console.log('Insertando datos...');
  await conn.query(seed);

  const [[m]] = await conn.query('SELECT COUNT(*) AS n FROM medications');
  const [[p]] = await conn.query('SELECT COUNT(*) AS n FROM pharmacies');
  console.log(`Listo. Medicamentos: ${m.n}, Farmacias: ${p.n}`);
  await conn.end();
}

run().catch((e) => { console.error('Error en setup-db:', e.message); process.exit(1); });
