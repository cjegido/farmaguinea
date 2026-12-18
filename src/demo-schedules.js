'use strict';

const { DAYS } = require('./openingHours');

const marker = 'data_horarios_simulados_20261218';
const guardias = [
  { city: 'Malabo', name: 'Farmacia Los Ángeles' },
  { city: 'Malabo', name: 'Farmacia La Roca' },
  { city: 'Bata', name: 'Farmacia La Paz' },
  { city: 'Bata', name: 'Farmacia Tania' },
];
const mbogoSogo = ['Farmacia Europa', 'Farmacia Tania'];

function normalize(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
}

function matching(rows, city, name) {
  return rows.filter((row) => normalize(row.city) === normalize(city) && normalize(row.name) === normalize(name));
}

async function applyDemoSchedules(conn) {
  await conn.beginTransaction();
  try {
    const [done] = await conn.query('SELECT name FROM schema_migrations WHERE name = ? FOR UPDATE', [marker]);
    if (done.length) {
      await conn.commit();
      return { alreadyApplied: true };
    }

    const [rows] = await conn.query('SELECT id, name, city FROM pharmacies FOR UPDATE');
    const guardIds = guardias.map((guard) => {
      const matches = matching(rows, guard.city, guard.name).sort((a, b) => String(a.id).localeCompare(String(b.id)));
      if (!matches.length) throw new Error(`No se encontró ${guard.name} en ${guard.city} para la guardia simulada.`);
      return matches[0].id;
    });
    const locationIds = mbogoSogo.flatMap((name) => {
      const matches = matching(rows, 'Bata', name);
      if (!matches.length) throw new Error(`No se encontró ${name} en Bata para actualizar su barrio.`);
      return matches.map((row) => row.id);
    });
    const weekly = Object.fromEntries(DAYS.map(({ key }) => [key, [
      { open: '08:00', close: '12:00' },
      { open: '16:00', close: '20:00' },
    ]]));
    await conn.query(
      'UPDATE pharmacies SET demo_weekly_schedule = ?, demo_on_duty = CASE WHEN id IN (?) THEN 1 ELSE 0 END',
      [JSON.stringify(weekly), guardIds]
    );
    await conn.query(
      'UPDATE pharmacies SET street = ?, address = NULL, reference_point = NULL, latitude = NULL, longitude = NULL WHERE id IN (?)',
      ['Mbogo Sogo', locationIds]
    );
    await conn.query('INSERT INTO schema_migrations (name) VALUES (?)', [marker]);
    await conn.commit();
    return { alreadyApplied: false, pharmacies: rows.length, guards: guardIds.length };
  } catch (error) {
    await conn.rollback();
    throw error;
  }
}

module.exports = { applyDemoSchedules };
