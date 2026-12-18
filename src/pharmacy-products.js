'use strict';

const { InventoryError } = require('./inventory');

const PRODUCT_CATEGORIES = [
  { id: 'leche', name: 'Leche', expiryRequired: true },
  { id: 'compresas', name: 'Compresas', expiryRequired: false },
  { id: 'esparadrapo', name: 'Esparadrapo', expiryRequired: false },
  { id: 'tiritas', name: 'Tiritas', expiryRequired: false },
  { id: 'preservativos', name: 'Preservativos', expiryRequired: true },
  { id: 'panales', name: 'Pañales', expiryRequired: false },
  { id: 'gasas', name: 'Gasas', expiryRequired: false },
  { id: 'vendas', name: 'Vendas', expiryRequired: false },
  { id: 'algodon', name: 'Algodón', expiryRequired: false },
  { id: 'guantes', name: 'Guantes', expiryRequired: false },
  { id: 'mascarillas', name: 'Mascarillas', expiryRequired: false },
  { id: 'toallitas', name: 'Toallitas', expiryRequired: false },
  { id: 'jabon', name: 'Jabón', expiryRequired: false },
];

function validateProduct(input, pharmacyId, now = Date.now()) {
  if (!input || input.pharmacyId !== pharmacyId) {
    throw new InventoryError('WRONG_PHARMACY', 'El producto pertenece a otra farmacia.', 403);
  }
  if (typeof input.id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(input.id)) {
    throw new InventoryError('INVALID_PRODUCT', 'El identificador del producto no es válido.');
  }
  const category = PRODUCT_CATEGORIES.find((item) => item.id === input.category);
  if (!category) throw new InventoryError('INVALID_CATEGORY', 'Selecciona una categoría de productos.');
  const brand = typeof input.brand === 'string' ? input.brand.trim() : '';
  const presentation = typeof input.presentation === 'string' ? input.presentation.trim() : '';
  if (!brand || brand.length > 100 || !presentation || presentation.length > 150) {
    throw new InventoryError('INVALID_PRODUCT', 'Indica la marca y la presentación del producto.');
  }
  if (typeof input.hasExpiry !== 'boolean' || (category.expiryRequired && !input.hasExpiry)) {
    throw new InventoryError('INVALID_EXPIRY', 'Comprueba la fecha de caducidad del producto.');
  }
  const date = input.expiryDate;
  if (input.hasExpiry) {
    const parsed = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T00:00:00Z`) : null;
    if (!parsed || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
      throw new InventoryError('INVALID_EXPIRY', 'Introduce una fecha de caducidad válida.');
    }
  } else if (date !== null) {
    throw new InventoryError('INVALID_EXPIRY', 'Revisa la fecha de caducidad del producto.');
  }
  if (!Number.isInteger(input.quantity) || input.quantity < 0 || input.quantity > 2147483647) {
    throw new InventoryError('INVALID_QUANTITY', 'Introduce una cantidad entera válida.');
  }
  if (input.price !== null && (typeof input.price !== 'string' || !/^\d{1,8}(?:\.\d{1,2})?$/.test(input.price))) {
    throw new InventoryError('INVALID_PRICE', 'Introduce un precio válido en XAF.');
  }
  const updated = typeof input.updatedAt === 'string' ? Date.parse(input.updatedAt) : NaN;
  if (!Number.isFinite(updated) || updated < Date.UTC(2000, 0, 1) || updated > now + 5 * 60 * 1000) {
    throw new InventoryError('INVALID_CLOCK', 'Comprueba la fecha y hora del dispositivo.');
  }
  return { ...input, brand, presentation, categoryInfo: category, updated };
}

async function saveProduct(pool, pharmacyId, input) {
  const product = validateProduct(input, pharmacyId);
  const catalogId = `pr_${Buffer.from(product.id.replace(/-/g, ''), 'hex').toString('base64url')}`;
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [pharmacies] = await conn.query('SELECT id FROM pharmacies WHERE id = ? FOR UPDATE', [pharmacyId]);
    if (!pharmacies.length) throw new InventoryError('PHARMACY_NOT_FOUND', 'No se encontró la farmacia.', 404);
    const [rows] = await conn.query(
      `SELECT *, DATE_FORMAT(expiry_date, '%Y-%m-%d') AS expiry_iso,
       TIMESTAMPDIFF(MICROSECOND, '1970-01-01 00:00:00', client_updated_at) / 1000 AS client_ms
       FROM pharmacy_products WHERE id = ? FOR UPDATE`, [product.id]
    );
    const existing = rows[0];
    if (existing && existing.pharmacy_id !== pharmacyId) {
      throw new InventoryError('PRODUCT_NOT_FOUND', 'No se encontró el producto.', 404);
    }
    if (existing && product.updated <= Number(existing.client_ms)) {
      const same = product.updated === Number(existing.client_ms) &&
        existing.category === product.category && existing.brand === product.brand &&
        existing.presentation === product.presentation && existing.expiry_iso === product.expiryDate &&
        Number(existing.stock_quantity) === product.quantity &&
        (existing.unit_price_xaf === null ? product.price === null : Number(existing.unit_price_xaf) === Number(product.price));
      if (!same) throw new InventoryError('STALE_PRODUCT', 'Hay otra actualización de este producto. Revísala antes de guardar.', 409);
      await conn.commit();
      return;
    }
    const name = `${product.categoryInfo.name} · ${product.brand} · ${product.presentation}`;
    if (name.length > 255) throw new InventoryError('INVALID_PRODUCT', 'La marca y la presentación son demasiado largas.');
    const timestamp = new Date(product.updated).toISOString().replace('T', ' ').replace('Z', '');
    if (existing) {
      await conn.query(
        'UPDATE medications SET nombre_comercial=?, presentacion=?, laboratorio=? WHERE id=?',
        [name, product.presentation, product.brand, existing.catalog_id]
      );
      await conn.query(
        `UPDATE pharmacy_products SET category=?, brand=?, presentation=?, expiry_date=?, stock_quantity=?,
         unit_price_xaf=?, client_updated_at=? WHERE id=? AND pharmacy_id=?`,
        [product.category, product.brand, product.presentation, product.expiryDate, product.quantity, product.price, timestamp, product.id, pharmacyId]
      );
    } else {
      await conn.query(
        `INSERT INTO medications (id, nombre_comercial, principio_activo, presentacion, laboratorio, requiere_receta,
         excluir_de_busqueda_por_sintoma, nota_ficha, activo) VALUES (?, ?, '[]', ?, ?, 0, 1, ?, 1)`,
        [catalogId, name, product.presentation, product.brand, 'Producto añadido por la farmacia. Comprueba la presentación y la fecha de caducidad en el envase.']
      );
      await conn.query(
        `INSERT INTO pharmacy_products (id, pharmacy_id, catalog_id, category, brand, presentation, expiry_date,
         stock_quantity, unit_price_xaf, client_updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [product.id, pharmacyId, catalogId, product.category, product.brand, product.presentation,
          product.expiryDate, product.quantity, product.price, timestamp]
      );
    }
    await conn.commit();
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

module.exports = { PRODUCT_CATEGORIES, validateProduct, saveProduct };
