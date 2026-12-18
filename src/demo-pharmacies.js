'use strict';

const crypto = require('node:crypto');

// Names are drawn from public directories; no affiliation or current details are verified.
const pharmacies = [
  { id: 'demo_ph_malabo_europa', name: 'Farmacia Europa', city: 'Malabo' },
  { id: 'demo_ph_malabo_amor', name: 'Farmacia El Amor', city: 'Malabo' },
  { id: 'demo_ph_malabo_pharmafrica', name: 'Pharmafrica', city: 'Malabo' },
  { id: 'demo_ph_malabo_cofarma', name: 'Cofarma', city: 'Malabo', address: 'Km 5, carretera del Aeropuerto' },
  { id: 'demo_ph_malabo_gefarma', name: 'Gefarma', city: 'Malabo' },
  { id: 'demo_ph_bata_moringa', name: 'Farmacia Moringa', city: 'Bata' },
  { id: 'demo_ph_bata_paquita', name: 'Farmacia Paquita', city: 'Bata' },
  { id: 'demo_ph_bata_nkuantoma', name: 'Farmacia Nkuantoma 1', city: 'Bata' },
  { id: 'demo_ph_bata_grande', name: 'La Grande Pharmacie Bata', city: 'Bata', address: 'Calle Mbongo Nsogo' },
  { id: 'demo_ph_bata_malabo', name: 'Farmacia Malabo', city: 'Bata' },
];

const medicineIds = [
  '6b011775584ea3242f6db362',
  '6b011775584ea3242f6db361',
  '6b011775584ea3242f6db360',
  '6b011775be1d9da2a5dcaf20',
  '6b011775b527c8cfa0c50cb8',
  '6b011775584ea3242f6db354',
];
const serviceIds = [
  '6b0126cbe39477b39eaab36b',
  '6b0126cbe39477b39eaab36c',
  '6b0126cbe39477b39eaab372',
];

function demoId(kind, pharmacyId, itemId) {
  const hash = crypto.createHash('sha256').update(`${pharmacyId}:${itemId}`).digest('hex');
  return `demo_${kind}_${hash.slice(0, 24)}`;
}

async function importDemoPharmacies(conn) {
  await conn.beginTransaction();
  try {
    const [medicines] = await conn.query(
      'SELECT id FROM medications WHERE activo = 1 AND id IN (?)', [medicineIds]
    );
    const [services] = await conn.query(
      'SELECT id FROM services_catalog WHERE activo = 1 AND id IN (?)', [serviceIds]
    );
    if (medicines.length !== medicineIds.length || services.length !== serviceIds.length) {
      throw new Error('Faltan medicamentos o servicios activos necesarios para las fichas de prueba.');
    }

    let created = 0;
    for (const pharmacy of pharmacies) {
      const [existing] = await conn.query(
        'SELECT id, name, city, estado FROM pharmacies WHERE id = ? OR (name = ? AND city = ?)',
        [pharmacy.id, pharmacy.name, pharmacy.city]
      );
      if (existing.some((row) => row.id !== pharmacy.id || row.estado !== 'demo' ||
        row.name !== pharmacy.name || row.city !== pharmacy.city)) {
        throw new Error(`Ya existe una farmacia diferente con el nombre ${pharmacy.name} en ${pharmacy.city}. No se ha modificado.`);
      }
      if (!existing.length) {
        await conn.query(
          `INSERT INTO pharmacies (id, name, tipo_establecimiento, address, city, estado, verified, created_date)
           VALUES (?, ?, 'farmacia', ?, ?, 'demo', 0, NOW())`,
          [pharmacy.id, pharmacy.name, pharmacy.address || null, pharmacy.city]
        );
        created++;
      }

      const [stock] = await conn.query(
        'SELECT medicine_id FROM pharmacy_stock WHERE farmacia_id = ?', [pharmacy.id]
      );
      const stocked = new Set(stock.map((row) => row.medicine_id));
      for (const [index, medicineId] of medicineIds.entries()) {
        if (stocked.has(medicineId)) continue;
        await conn.query(
          `INSERT INTO pharmacy_stock (id, farmacia_id, medicine_id, disponible, precio_xaf, cantidad, is_demo, updated_date)
           VALUES (?, ?, ?, ?, ?, ?, 1, NOW())`,
          [demoId('st', pharmacy.id, medicineId), pharmacy.id, medicineId,
            index === 5 ? 'no' : 'si', 1000 + index * 500, index === 5 ? 0 : 5]
        );
      }

      const [assignedServices] = await conn.query(
        'SELECT servicio_id FROM pharmacy_services WHERE farmacia_id = ?', [pharmacy.id]
      );
      const assigned = new Set(assignedServices.map((row) => row.servicio_id));
      for (const serviceId of serviceIds) {
        if (assigned.has(serviceId)) continue;
        await conn.query(
          `INSERT INTO pharmacy_services (id, farmacia_id, servicio_id, disponible)
           VALUES (?, ?, ?, 'si')`,
          [demoId('sv', pharmacy.id, serviceId), pharmacy.id, serviceId]
        );
      }
    }
    await conn.commit();
    return { created, total: pharmacies.length };
  } catch (error) {
    await conn.rollback();
    throw error;
  }
}

module.exports = { pharmacies, importDemoPharmacies };
