'use strict';

if (process.argv[2] !== '--apply') {
  console.error('Uso: node scripts/importar-farmacias-demo.js --apply');
  process.exit(1);
}

require('dotenv').config();
const { pool } = require('../src/db');
const { importDemoPharmacies } = require('../src/demo-pharmacies');
const { applyDemoSchedules } = require('../src/demo-schedules');

async function run() {
  let conn;
  try {
    conn = await pool.getConnection();
    const result = await importDemoPharmacies(conn);
    console.log(result.alreadyApplied
      ? 'Las fichas solicitadas ya se actualizaron.'
      : `Farmacias: ${result.removed} fichas anteriores retiradas; ${result.created} creadas; ${result.total} fichas solicitadas disponibles.`);
    const schedules = await applyDemoSchedules(conn);
    console.log(schedules.alreadyApplied
      ? 'Los horarios simulados ya se prepararon.'
      : `Horarios simulados: ${schedules.pharmacies} farmacias; ${schedules.guards} guardias.`);
  } finally {
    if (conn) conn.release();
    await pool.end();
  }
}

run().catch((error) => {
  console.error('No se completó la actualización de farmacias u horarios:', error.message);
  process.exitCode = 1;
});
