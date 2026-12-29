'use strict';
const { Worker } = require('node:worker_threads');
const { randomUUID } = require('node:crypto');
const { validateBatch, InventoryError } = require('./inventory');
const { parseScannedCode } = require('./barcodeScannerService');

const clean = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
const headers = ['medicamento y concentracion','presentacion','laboratorio','cantidad','caducidad','precio (xaf)','codigo de barras'];
const key = (id, lab, date) => JSON.stringify([String(id), clean(lab), date]);
const invalid = message => new InventoryError('IMPORT', message);

function readFile(file) {
  if (!file || !/\.(csv|xlsx)$/i.test(file.originalname)) throw invalid('Selecciona una plantilla CSV o XLSX.');
  return new Promise((resolve, reject) => {
    const worker = new Worker(require.resolve('./importReader'), {
      workerData: { inventoryFile: file.buffer, excel: /\.xlsx$/i.test(file.originalname) },
      resourceLimits: { maxOldGenerationSizeMb: 128 }
    });
    const timer = setTimeout(() => finish(null), 12000);
    let finished = false;
    function finish(rows) {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      worker.terminate();
      if (rows) resolve(rows);
      else reject(invalid('No se pudo leer el archivo. Usa la plantilla con hasta 5000 filas y CSV en UTF-8.'));
    }
    worker.once('message', finish);
    worker.once('error', () => finish(null));
    worker.once('exit', () => finish(null));
  });
}

function review(rows, pharmacyId, catalog, codes, existing, selected = null) {
  const head = rows[0] || [];
  if (head.length < 5 || head.some((h,i) => clean(h) !== headers[i]))
    throw invalid('Mantén los encabezados y el orden de la plantilla.');
  const matches = new Map();
  const byId = new Map(catalog.map(m => [String(m.id), m]));
  for (const m of catalog) {
    const name = clean([m.nombre_comercial, m.concentracion].filter(Boolean).join(' '));
    for (const presentation of [m.presentacion || m.forma, [m.forma,m.presentacion].filter(Boolean).join(' ')]) {
      const k = JSON.stringify([name, clean(presentation)]);
      if (!matches.has(k)) matches.set(k, new Set());
      matches.get(k).add(String(m.id));
    }
  }
  const barcodes = new Map(codes.map(c => [String(c.ean13), String(c.medication_id)]));
  const seen = new Set(existing.map(b => key(b.medication_id,b.lab,b.expiry)));
  const result = [];
  for (let i=1; i<rows.length; i++) {
    const cells = rows[i];
    if (!cells.some(Boolean)) continue;
    const line = i+1;
    if (selected && !Object.hasOwn(selected,line)) continue;
    const row = { line, cells };
    result.push(row);
    const [name, presentation, manufacturer, qty, expiryDate, price, code] = cells;
    try {
      if (cells.length > head.length || !name || !presentation || !/^\d+$/.test(qty || '') ||
          !/^[1-9]/.test(expiryDate || '') || cells.some(v => v.length > 255))
        throw invalid('Revisa los campos obligatorios, la cantidad y la fecha.');
      const ids = matches.get(JSON.stringify([clean(name),clean(presentation)]));
      let linked;
      if (code) {
        try { linked = barcodes.get(parseScannedCode(code).ean13); }
        catch { throw invalid('Código de barras no válido.'); }
        if (linked && !ids?.has(linked)) throw invalid('El código y la ficha no coinciden. Revisa el envase.');
      }
      const auto = linked || (!code && ids?.size === 1 ? [...ids][0] : null);
      const id = selected ? selected[line] : auto;
      if (selected && (!byId.has(id) || (auto && auto !== id))) throw invalid('Revisa la ficha seleccionada.');
      const batch = validateBatch({
        pharmacyId, kind:'manual-medicine', id:randomUUID(), catalogId:id || 'pending',
        manufacturer, quantity:Number(qty), expiryDate, price:price ? price.replace(',','.') : null,
        updatedAt:new Date().toISOString()
      }, pharmacyId);
      if (!id) { row.review = code ? 'Código sin vincular' : 'Selecciona la ficha'; continue; }
      const k = key(id,manufacturer,expiryDate);
      if (seen.has(k)) throw invalid('Posible duplicado en el archivo o inventario.');
      seen.add(k);
      row.batch = batch;
    } catch (e) {
      if (!(e instanceof InventoryError)) throw e;
      row.error = e.message;
    }
  }
  if (!result.length) throw invalid('No hay filas para importar.');
  return result;
}

async function run(pool, pharmacyId, rows, selected) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [ph] = await conn.query('SELECT name, estado, license_doc, verified FROM pharmacies WHERE id=? FOR UPDATE',[pharmacyId]);
    const p = ph[0];
    if (!p || p.estado === 'desactivada' || !(p.license_doc || (Number(p.verified) && ['activa','aprobada','verificada','listada'].includes(p.estado))))
      throw invalid('La farmacia necesita un permiso válido.');
    const [catalog] = await conn.query(`SELECT id,nombre_comercial,concentracion,forma,presentacion,laboratorio FROM medications
      WHERE activo=1 AND NOT EXISTS (SELECT 1 FROM pharmacy_products WHERE catalog_id=medications.id) ORDER BY nombre_comercial`);
    const [codes] = await conn.query(`SELECT g.ean13,l.medication_id FROM global_medicines g
      JOIN global_medicine_catalog_links l ON l.global_medicine_id=g.id`);
    const [existing] = await conn.query(`SELECT medication_id,pharmacy_laboratory lab,DATE_FORMAT(expiry_date,'%Y-%m-%d') expiry
      FROM pharmacy_manual_medicine_batches WHERE pharmacy_id=?
      UNION ALL SELECT l.medication_id,b.pharmacy_laboratory,DATE_FORMAT(b.expiry_date,'%Y-%m-%d')
      FROM pharmacy_inventory_batches b JOIN global_medicine_catalog_links l ON l.global_medicine_id=b.medicine_id
      WHERE b.pharmacy_id=?`,[pharmacyId,pharmacyId]);
    const list = review(rows,pharmacyId,catalog,codes,existing,selected);
    if (selected) {
      if (list.length !== Object.keys(selected).length || list.some(r => !r.batch))
        throw invalid('Hay filas repetidas o con cambios. Vuelve a revisar antes de guardar.');
      const values = list.map(({batch:b}) => [b.id,pharmacyId,b.catalogId,b.manufacturer,b.expiryDate,b.quantity,b.price,b.updatedAt.slice(0,23).replace('T',' ')]);
      for (let i=0; i<values.length; i+=200) {
        await conn.query(`INSERT INTO pharmacy_manual_medicine_batches
          (id,pharmacy_id,medication_id,pharmacy_laboratory,expiry_date,stock_quantity,unit_price_xaf,client_updated_at)
          VALUES ?`,[values.slice(i,i+200)]);
      }
    }
    await conn.commit();
    if (selected) return { saved:list.length };
    return { catalog:catalog.map(m => [String(m.id),[m.nombre_comercial,m.concentracion,m.forma,m.presentacion,m.laboratorio].filter(Boolean).join(' · ')]),
      list:list.map(({batch,...r}) => ({...r,id:batch?.catalogId})) };
  } catch (err) { await conn.rollback(); throw err; }
  finally { conn.release(); }
}
module.exports = { readFile, review, run };
