'use strict';

if (process.argv[2] !== '--apply') {
  console.error('Uso: node scripts/importar-farmacias-demo.js --apply');
  process.exit(1);
}

require('dotenv').config();
const { pool } = require('../src/db');
const { importDemoPharmacies } = require('../src/demo-pharmacies');

async function run() {
  let conn;
  try {
    conn = await pool.getConnection();
    const result = await importDemoPharmacies(conn);
    console.log(`Farmacias de prueba: ${result.created} creadas; ${result.total} fichas disponibles.`);
  } finally {
    if (conn) conn.release();
    await pool.end();
  }
}

run().catch((error) => {
  console.error('No se importaron las farmacias de prueba:', error.message);
  process.exitCode = 1;
});
