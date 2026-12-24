'use strict';

const crypto = require('crypto');
const { parseScannedCode, createCrowdsourcedMedicine, BarcodeError } = require('./barcodeScannerService');
const { normalize } = require('./search');

class InventoryError extends Error {
  constructor(code, message, status = 400) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

function validateBatch(input, pharmacyId, now = Date.now()) {
  if (!input || input.pharmacyId !== pharmacyId) {
    throw new InventoryError('WRONG_PHARMACY', 'Este registro pertenece a otra farmacia. Inicia sesión con la cuenta correcta.', 403);
  }
  if (typeof input.id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(input.id)) {
    throw new InventoryError('INVALID_BATCH', 'El registro de inventario no es válido.');
  }
  const manual = input.kind === 'manual-medicine';
  let ean13 = null;
  if (manual) {
    if (input.code != null || typeof input.catalogId !== 'string' || !input.catalogId.trim() || input.catalogId.length > 32) {
      throw new InventoryError('INVALID_MEDICINE', 'Selecciona un medicamento del catálogo.');
    }
  } else {
    try { ({ ean13 } = parseScannedCode(input.code)); }
    catch (error) {
      if (error instanceof BarcodeError) throw new InventoryError(error.code, error.message);
      throw error;
    }
  }
  const date = input.expiryDate;
  const dateValue = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T00:00:00Z`) : null;
  if (!dateValue || Number.isNaN(dateValue.getTime()) || dateValue.toISOString().slice(0, 10) !== date) {
    throw new InventoryError('INVALID_EXPIRY', 'Introduce una fecha de caducidad válida.');
  }
  const quantity = input.quantity;
  if (!Number.isInteger(quantity) || quantity < 0 || quantity > 2147483647) {
    throw new InventoryError('INVALID_QUANTITY', 'Introduce una cantidad entera válida.');
  }
  const price = input.price;
  if (price !== null && (typeof price !== 'string' || !/^\d{1,8}(?:\.\d{1,2})?$/.test(price))) {
    throw new InventoryError('INVALID_PRICE', 'Introduce un precio válido en XAF.');
  }
  const manufacturer = typeof input.manufacturer === 'string' ? input.manufacturer.trim() : '';
  if (!manufacturer || manufacturer.length > 255) throw new InventoryError('INVALID_MANUFACTURER', 'Indica el laboratorio del envase.');
  const updated = typeof input.updatedAt === 'string' ? Date.parse(input.updatedAt) : NaN;
  if (!Number.isFinite(updated) || updated < Date.UTC(2000, 0, 1) || updated > now + 5 * 60 * 1000) {
    throw new InventoryError('INVALID_CLOCK', 'Comprueba la fecha y hora del dispositivo.');
  }
  if (input.catalogId !== null && (typeof input.catalogId !== 'string' || input.catalogId.length > 32)) {
    throw new InventoryError('INVALID_MEDICINE', 'La ficha seleccionada no es válida.');
  }
  return { ...input, ean13, manufacturer, batchNumber: null, updated };
}

async function available(conn, pharmacyId, catalogId) {
  const [rows] = await conn.query(
    `SELECT medicine_id FROM pharmacy_public_inventory
     WHERE farmacia_id = ? AND medicine_id = ? AND is_demo = 0 AND is_available = 1 LIMIT 1`,
    [pharmacyId, catalogId]
  );
  return rows.length > 0;
}

async function saveManualBatch(pool, pharmacyId, batch) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [pharmacies] = await conn.query('SELECT id FROM pharmacies WHERE id = ? FOR UPDATE', [pharmacyId]);
    if (!pharmacies.length) throw new InventoryError('PHARMACY_NOT_FOUND', 'No se encontró la farmacia.', 404);
    const [rows] = await conn.query(
      "SELECT *, DATE_FORMAT(expiry_date, '%Y-%m-%d') AS expiry_iso, TIMESTAMPDIFF(MICROSECOND, '1970-01-01 00:00:00', client_updated_at) / 1000 AS client_ms FROM pharmacy_manual_medicine_batches WHERE id = ? FOR UPDATE",
      [batch.id]
    );
    const existing = rows[0];
    if (existing && existing.pharmacy_id !== pharmacyId) {
      throw new InventoryError('BATCH_NOT_FOUND', 'No se encontró el registro de inventario.', 404);
    }
    const [other] = await conn.query('SELECT id FROM pharmacy_inventory_batches WHERE id = ? FOR UPDATE', [batch.id]);
    if (other.length) throw new InventoryError('BATCH_ID_CONFLICT', 'El identificador ya está en uso. Vuelve a guardar el medicamento.', 409);
    if (existing && existing.medication_id !== batch.catalogId) {
      throw new InventoryError('MEDICINE_CHANGED', 'No se puede cambiar el medicamento de este registro.', 409);
    }
    if (!existing) {
      const [catalog] = await conn.query(
        'SELECT id, nombre_comercial, concentracion, forma, presentacion, laboratorio FROM medications WHERE id = ? AND activo = 1 AND NOT EXISTS (SELECT 1 FROM pharmacy_products WHERE catalog_id = medications.id) FOR UPDATE',
        [batch.catalogId]
      );
      if (!catalog.length) throw new InventoryError('CATALOG_NOT_FOUND', 'La ficha seleccionada ya no está disponible. Actualiza el catálogo.', 409);
      const fields = ['nombre_comercial', 'concentracion', 'forma', 'presentacion'];
      if (!batch.catalogSnapshot || fields.some((field) =>
        typeof batch.catalogSnapshot[field] !== 'string' || batch.catalogSnapshot[field] !== (catalog[0][field] || ''))) {
        throw new InventoryError('CATALOG_CHANGED', 'La ficha del catálogo cambió. Vuelve a seleccionarla y comprueba el envase.', 409);
      }
    }
    if (existing && batch.updated <= Number(existing.client_ms)) {
      const same = batch.updated === Number(existing.client_ms) &&
        existing.expiry_iso === batch.expiryDate && Number(existing.stock_quantity) === batch.quantity &&
        (existing.unit_price_xaf === null ? batch.price === null : Number(existing.unit_price_xaf) === Number(batch.price));
      if (!same) throw new InventoryError('STALE_BATCH', 'Hay otra actualización del inventario. Revísala antes de guardar.', 409);
      await conn.commit();
      return { publishedMedicineId: null };
    }
    const previouslyAvailable = await available(conn, pharmacyId, batch.catalogId);
    const timestamp = new Date(batch.updated).toISOString().replace('T', ' ').replace('Z', '');
    if (existing) {
      await conn.query(
        `UPDATE pharmacy_manual_medicine_batches SET pharmacy_laboratory=?, expiry_date=?, stock_quantity=?, unit_price_xaf=?,
         client_updated_at=? WHERE id=? AND pharmacy_id=?`,
        [batch.manufacturer, batch.expiryDate, batch.quantity, batch.price, timestamp, batch.id, pharmacyId]
      );
    } else {
      await conn.query(
        `INSERT INTO pharmacy_manual_medicine_batches
         (id, pharmacy_id, medication_id, batch_number, pharmacy_laboratory, expiry_date, stock_quantity, unit_price_xaf, client_updated_at)
         VALUES (?, ?, ?, NULL, ?, ?, ?, ?, ?)`,
        [batch.id, pharmacyId, batch.catalogId, batch.manufacturer, batch.expiryDate, batch.quantity, batch.price, timestamp]
      );
    }
    const nowAvailable = await available(conn, pharmacyId, batch.catalogId);
    await conn.commit();
    return { publishedMedicineId: !previouslyAvailable && nowAvailable ? batch.catalogId : null };
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally { conn.release(); }
}

async function saveBatch(pool, pharmacyId, input) {
  const batch = validateBatch(input, pharmacyId);
  if (batch.kind === 'manual-medicine') return saveManualBatch(pool, pharmacyId, batch);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [pharmacies] = await conn.query('SELECT id FROM pharmacies WHERE id = ? FOR UPDATE', [pharmacyId]);
    if (!pharmacies.length) throw new InventoryError('PHARMACY_NOT_FOUND', 'No se encontró la farmacia.', 404);
    const [existingRows] = await conn.query(
      "SELECT *, DATE_FORMAT(expiry_date, '%Y-%m-%d') AS expiry_iso, TIMESTAMPDIFF(MICROSECOND, '1970-01-01 00:00:00', client_updated_at) / 1000 AS client_ms FROM pharmacy_inventory_batches WHERE id = ? FOR UPDATE",
      [batch.id]
    );
    const existing = existingRows[0];
    if (existing && existing.pharmacy_id !== pharmacyId) {
      throw new InventoryError('BATCH_NOT_FOUND', 'No se encontró el registro de inventario.', 404);
    }
    const [other] = await conn.query('SELECT id FROM pharmacy_manual_medicine_batches WHERE id = ? FOR UPDATE', [batch.id]);
    if (other.length) throw new InventoryError('BATCH_ID_CONFLICT', 'El identificador ya está en uso. Vuelve a guardar el medicamento.', 409);

    const additional = batch.medicine && batch.medicine.additionalIngredients || [];
    if (!Array.isArray(additional) || additional.length > 20 || additional.some((item) =>
      !item || typeof item.name !== 'string' || !item.name.trim() || item.name.length > 255 ||
      typeof item.dosage !== 'string' || item.dosage.length > 255)) {
      throw new InventoryError('INVALID_MEDICINE', 'Revisa los principios activos y sus dosis.');
    }
    let [medicines] = await conn.query('SELECT * FROM global_medicines WHERE ean13 = ? FOR UPDATE', [batch.ean13]);
    if (!medicines.length) {
      if (!batch.medicine || typeof batch.medicine.name !== 'string' || typeof batch.medicine.ingredient !== 'string') {
        throw new InventoryError('MEDICINE_REQUIRED', 'Indica el nombre y el principio activo del medicamento.');
      }
      try {
        await createCrowdsourcedMedicine({
          ean13: batch.ean13,
          commercial_name: batch.medicine.name,
          active_ingredients: [{ name: batch.medicine.ingredient, dosage: batch.medicine.dosage || null }, ...additional],
          image_url: batch.medicine.imageUrl || null,
        }, conn);
      } catch (error) {
        if (error instanceof BarcodeError) throw new InventoryError(error.code, error.message, error.code === 'MEDICINE_EXISTS' ? 409 : 400);
        throw error;
      }
      [medicines] = await conn.query('SELECT * FROM global_medicines WHERE ean13 = ? FOR UPDATE', [batch.ean13]);
    }
    const medicine = medicines[0];
    const ingredients = typeof medicine.active_ingredients === 'string'
      ? JSON.parse(medicine.active_ingredients) : medicine.active_ingredients;
    if (!batch.medicine || normalize(batch.medicine.name || '') !== normalize(medicine.commercial_name) ||
        normalize(batch.medicine.ingredient || '') !== normalize(ingredients[0] && ingredients[0].name) ||
        normalize(batch.medicine.dosage || '') !== normalize(ingredients[0] && ingredients[0].dosage) ||
        JSON.stringify(additional.map((item) => [normalize(item.name), normalize(item.dosage)])) !==
          JSON.stringify(ingredients.slice(1).map((item) => [normalize(item.name), normalize(item.dosage)]))) {
      throw new InventoryError('MEDICINE_CHANGED', 'El medicamento de este código cambió. Vuelve a buscarlo y confirma la ficha.', 409);
    }
    if (existing && existing.medicine_id !== medicine.id) {
      throw new InventoryError('MEDICINE_CHANGED', 'No se puede cambiar el medicamento de este registro.', 409);
    }

    const [links] = await conn.query('SELECT medication_id FROM global_medicine_catalog_links WHERE global_medicine_id = ? FOR UPDATE', [medicine.id]);
    if (links.length && batch.catalogId && links[0].medication_id !== batch.catalogId) {
      throw new InventoryError('CATALOG_CHANGED', 'Este código ya está vinculado a otra ficha. Revisa el medicamento.', 409);
    }
    let catalogId = links.length ? links[0].medication_id : batch.catalogId;
    if (!links.length) {
      if (catalogId) {
        const [catalog] = await conn.query(
          'SELECT id FROM medications WHERE id = ? AND activo = 1 AND NOT EXISTS (SELECT 1 FROM pharmacy_products WHERE catalog_id = medications.id)',
          [catalogId]
        );
        if (!catalog.length) throw new InventoryError('CATALOG_NOT_FOUND', 'La ficha seleccionada ya no está disponible.', 409);
      } else {
        catalogId = `gm_${crypto.randomBytes(12).toString('hex')}`;
        await conn.query(
          `INSERT INTO medications (id, nombre_comercial, principio_activo, forma, laboratorio, requiere_receta, nota_ficha, activo)
           VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
          [catalogId, medicine.commercial_name, JSON.stringify(ingredients.map((item) => item.name)),
            medicine.dosage_form, medicine.manufacturer, medicine.requires_prescription === 1 ? 1 : 0,
            Number(medicine.is_verified) === 1
              ? 'Comprueba la presentación y las condiciones de prescripción con la farmacia.'
              : 'Ficha sin verificación independiente. Comprueba la presentación y las condiciones de prescripción con la farmacia.']
        );
      }
      await conn.query('INSERT INTO global_medicine_catalog_links (global_medicine_id, medication_id) VALUES (?, ?)', [medicine.id, catalogId]);
    }
    if (existing && batch.updated <= Number(existing.client_ms)) {
      if (batch.updated < Number(existing.client_ms)) {
        throw new InventoryError('STALE_BATCH', 'Hay una actualización más reciente del inventario. Revísala antes de guardar.', 409);
      }
      const same = String(existing.pharmacy_laboratory || '') === batch.manufacturer && existing.expiry_iso === batch.expiryDate &&
        Number(existing.stock_quantity) === batch.quantity &&
        (existing.unit_price_xaf === null ? batch.price === null : Number(existing.unit_price_xaf) === Number(batch.price));
      if (!same) throw new InventoryError('STALE_BATCH', 'El inventario tiene otra actualización a la misma hora. Revísala.', 409);
      await conn.commit();
      return { publishedMedicineId: null };
    }
    const previouslyAvailable = await available(conn, pharmacyId, catalogId);
    const timestamp = new Date(batch.updated).toISOString().replace('T', ' ').replace('Z', '');
    if (existing) {
      await conn.query(
        `UPDATE pharmacy_inventory_batches SET pharmacy_laboratory=?, expiry_date=?, stock_quantity=?, unit_price_xaf=?,
         sync_status='SYNCED', client_updated_at=? WHERE id=? AND pharmacy_id=?`,
        [batch.manufacturer, batch.expiryDate, batch.quantity, batch.price, timestamp, batch.id, pharmacyId]
      );
    } else {
      await conn.query(
        `INSERT INTO pharmacy_inventory_batches
         (id, pharmacy_id, medicine_id, batch_number, pharmacy_laboratory, expiry_date, stock_quantity, unit_price_xaf, sync_status, client_updated_at)
         VALUES (?, ?, ?, NULL, ?, ?, ?, ?, 'SYNCED', ?)`,
        [batch.id, pharmacyId, medicine.id, batch.manufacturer, batch.expiryDate, batch.quantity, batch.price, timestamp]
      );
    }
    const nowAvailable = await available(conn, pharmacyId, catalogId);
    await conn.commit();
    return { publishedMedicineId: !previouslyAvailable && nowAvailable ? catalogId : null };
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

module.exports = { InventoryError, validateBatch, saveBatch };
