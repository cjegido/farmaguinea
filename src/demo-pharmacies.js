'use strict';

const crypto = require('node:crypto');

const pharmacies = [
  { id: 'fg_malabo_angeles', name: 'Farmacia Los Ángeles', city: 'Malabo', street: 'Los Ángeles' },
  { id: 'fg_malabo_amanda', name: 'Farmacia Amanda', city: 'Malabo', street: 'Calle Nigeria' },
  { id: 'fg_malabo_roca', name: 'Farmacia La Roca', city: 'Malabo', street: 'Barrio Chino' },
  { id: 'fg_malabo_sonia', name: 'Farmacia Sonia', city: 'Malabo', street: 'Amilivia' },
  { id: 'fg_bata_roca', name: 'Farmacia La Roca', city: 'Bata', street: 'Zona' },
  { id: 'fg_bata_sonia', name: 'Farmacia Sonia', city: 'Bata', street: 'Mondoasi' },
  { id: 'fg_bata_paz', name: 'Farmacia La Paz', city: 'Bata', street: 'Nkoantoma', reference: 'Hospital La Paz' },
  { id: 'fg_bata_tania', name: 'Farmacia Tania', city: 'Bata', street: 'Mbogo Sogo' },
];

const oldIds = [
  'demo_ph_malabo_europa', 'demo_ph_malabo_amor', 'demo_ph_malabo_pharmafrica',
  'demo_ph_malabo_cofarma', 'demo_ph_malabo_gefarma', 'demo_ph_bata_moringa',
  'demo_ph_bata_paquita', 'demo_ph_bata_nkuantoma', 'demo_ph_bata_grande',
  'demo_ph_bata_malabo',
];
const medicines = [
  { id: '6b011775584ea3242f6db362', price: 50, unit: 'tira' },
  { id: '6b011775584ea3242f6db361', price: 250, unit: 'tira' },
];
const marker = 'data_farmacias_20261218';

function stockId(pharmacyId, medicineId) {
  const hash = crypto.createHash('sha256').update(`${pharmacyId}:${medicineId}`).digest('hex');
  return `demo_st_${hash.slice(0, 24)}`;
}

function isSeedSchedule(value) {
  const schedule = typeof value === 'string' ? JSON.parse(value) : value;
  const days = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
  return schedule && Object.keys(schedule).length === days.length && days.every((day) => {
    const slots = schedule[day];
    if (!Array.isArray(slots) || slots.length !== 1 || !slots[0]) return false;
    const slot = slots[0];
    return Object.keys(slot).length === 2 &&
      slot.open === (day === 'sun' ? '09:00' : '08:00') &&
      slot.close === (day === 'sun' ? '13:00' : '20:00');
  });
}

function normalizeName(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
}

async function importDemoPharmacies(conn) {
  await conn.beginTransaction();
  try {
    const [done] = await conn.query('SELECT name FROM schema_migrations WHERE name = ? FOR UPDATE', [marker]);
    if (done.length) {
      await conn.commit();
      return { alreadyApplied: true };
    }

    const [catalog] = await conn.query(
      'SELECT id FROM medications WHERE activo = 1 AND id IN (?)', [medicines.map((m) => m.id)]
    );
    if (catalog.length !== medicines.length) throw new Error('Faltan medicamentos activos del catálogo.');

    const [old] = await conn.query('SELECT id, estado FROM pharmacies WHERE id IN (?) FOR UPDATE', [oldIds]);
    if (old.some((pharmacy) => pharmacy.estado !== 'demo')) {
      throw new Error('Una ficha anterior ya no es de prueba; no se ha modificado.');
    }
    if (old.length) {
      const ids = old.map((pharmacy) => pharmacy.id);
      const [users] = await conn.query('SELECT id FROM pharmacy_users WHERE pharmacy_id IN (?) LIMIT 1 FOR UPDATE', [ids]);
      const [stock] = await conn.query('SELECT id FROM pharmacy_stock WHERE farmacia_id IN (?) AND COALESCE(is_demo, 0) <> 1 LIMIT 1 FOR UPDATE', [ids]);
      const [services] = await conn.query("SELECT id FROM pharmacy_services WHERE farmacia_id IN (?) AND LEFT(id, 8) <> 'demo_sv_' LIMIT 1 FOR UPDATE", [ids]);
      const [followers] = await conn.query('SELECT id FROM pharmacy_push_subscriptions WHERE pharmacy_id IN (?) LIMIT 1 FOR UPDATE', [ids]);
      if (users.length || stock.length || services.length || followers.length) {
        throw new Error('Una ficha anterior contiene datos o cuentas ajenos a la prueba; revísala antes de retirarla.');
      }
      await conn.query('DELETE FROM pharmacy_stock WHERE farmacia_id IN (?) AND is_demo = 1', [ids]);
      await conn.query('DELETE FROM pharmacy_services WHERE farmacia_id IN (?)', [ids]);
      await conn.query('DELETE FROM pharmacies WHERE id IN (?) AND estado = ?', [ids, 'demo']);
    }

    let created = 0;
    for (const pharmacy of pharmacies) {
      const [existing] = await conn.query(
        'SELECT id, name, city, license_number, description, weekly_schedule FROM pharmacies WHERE id = ? OR (name = ? AND city = ?) FOR UPDATE',
        [pharmacy.id, pharmacy.name, pharmacy.city]
      );
      if (existing.some((row) => row.id === pharmacy.id &&
        (normalizeName(row.name) !== normalizeName(pharmacy.name) || normalizeName(row.city) !== normalizeName(pharmacy.city)))) {
        throw new Error(`Hay un conflicto con ${pharmacy.name} en ${pharmacy.city}.`);
      }
      if (!existing.length) {
        await conn.query(
          `INSERT INTO pharmacies (id, name, tipo_establecimiento, street, city, reference_point, estado, verified, created_date)
           VALUES (?, ?, 'farmacia', ?, ?, ?, 'listada', 0, NOW())`,
          [pharmacy.id, pharmacy.name, pharmacy.street, pharmacy.city, pharmacy.reference || null]
        );
        existing.push({ id: pharmacy.id });
        created++;
      }
      for (const row of existing) {
        const id = row.id;
        await conn.query(
          'UPDATE pharmacies SET address = NULL, street = ?, reference_point = ?, latitude = NULL, longitude = NULL WHERE id = ?',
          [pharmacy.street, pharmacy.reference || null, id]
        );
        if (row.description === 'Farmacia de demostración de FarmaGuinea.' &&
            ['SIM-001', 'SIM-004'].includes(row.license_number)) {
          const [users] = await conn.query('SELECT id FROM pharmacy_users WHERE pharmacy_id = ? LIMIT 1 FOR UPDATE', [id]);
          await conn.query(
            `UPDATE pharmacies SET
             weekly_schedule = CASE WHEN ? THEN NULL ELSE weekly_schedule END,
             duty_shifts = CASE WHEN JSON_LENGTH(duty_shifts) = 0 THEN NULL ELSE duty_shifts END,
             phone = CASE WHEN phone = '+240 555 808 970' THEN NULL ELSE phone END,
             whatsapp = CASE WHEN whatsapp = '+240 555 808 970' THEN NULL ELSE whatsapp END,
             license_number = NULL, estado = CASE WHEN ? THEN estado ELSE 'listada' END,
             verified = CASE WHEN ? THEN verified ELSE 0 END, description = NULL WHERE id = ?`,
            [isSeedSchedule(row.weekly_schedule) ? 1 : 0, users.length ? 1 : 0, users.length ? 1 : 0, id]
          );
          await conn.query('DELETE FROM pharmacy_stock WHERE farmacia_id = ? AND is_demo = 1', [id]);
          await conn.query(`DELETE FROM pharmacy_services WHERE farmacia_id = ? AND id IN (?)
            AND disponible = 'si' AND precio_xaf IS NULL AND horario IS NULL AND notas IS NULL`,
            [id, ['6b0449fb34df0fed049bda8e', '6b0449fa7daa95a6dfd206e2']]);
        }
        for (const medicine of medicines) {
          const [stock] = await conn.query(
            'SELECT id, is_demo FROM pharmacy_stock WHERE farmacia_id = ? AND medicine_id = ? FOR UPDATE',
            [id, medicine.id]
          );
          if (stock.some((item) => Number(item.is_demo) !== 1)) continue;
          if (stock.length) {
            await conn.query(
              'UPDATE pharmacy_stock SET precio_xaf = ?, unidad_precio = ? WHERE farmacia_id = ? AND medicine_id = ? AND is_demo = 1',
              [medicine.price, medicine.unit, id, medicine.id]
            );
          } else {
            await conn.query(
              `INSERT INTO pharmacy_stock (id, farmacia_id, medicine_id, disponible, precio_xaf, unidad_precio, cantidad, is_demo, updated_date)
               VALUES (?, ?, ?, 'si', ?, ?, 1, 1, NOW())`,
              [stockId(id, medicine.id), id, medicine.id, medicine.price, medicine.unit]
            );
          }
        }
      }
    }
    await conn.query('INSERT INTO schema_migrations (name) VALUES (?)', [marker]);
    await conn.commit();
    return { alreadyApplied: false, removed: old.length, created, total: pharmacies.length };
  } catch (error) {
    await conn.rollback();
    throw error;
  }
}

module.exports = { pharmacies, oldIds, importDemoPharmacies };
