// Capa de caché local basada en IndexedDB para modo offline-first.
// Un object store por entidad + un store de metadatos con timestamp (TTL 72h).

const DB_NAME = 'farmaguinea';
const DB_VERSION = 1;
const ENTITIES = [
  'Medicine', 'Pharmacy', 'StockItem', 'StockMovement',
  'PharmacyLead', 'Service', 'PharmacyService', 'MedicineList',
];
const META_STORE = '_meta';

const hasIDB = typeof indexedDB !== 'undefined';
let dbPromise = null;

function openDb() {
  if (!hasIDB) return Promise.reject(new Error('IndexedDB no disponible'));
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const e of ENTITIES) {
        if (!db.objectStoreNames.contains(e)) db.createObjectStore(e, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(META_STORE)) db.createObjectStore(META_STORE, { keyPath: 'entity' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function run(store, mode, fn) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const t = db.transaction(store, mode);
    const s = t.objectStore(store);
    let result;
    try { result = fn(s); } catch (e) { reject(e); return; }
    t.oncomplete = () => resolve(result);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  });
}

export async function setCollection(entity, records) {
  if (!hasIDB) return;
  const db = await openDb();
  await new Promise((resolve, reject) => {
    const t = db.transaction(entity, 'readwrite');
    const s = t.objectStore(entity);
    s.clear();
    for (const r of records) s.put(r);
    t.oncomplete = () => resolve();
    t.onerror = () => reject(t.error);
  });
  await setMeta(entity, { timestamp: Date.now() });
}

export async function getCollection(entity) {
  if (!hasIDB) return [];
  try { return await run(entity, 'readonly', (s) => { const r = s.getAll(); return new Promise(res => r.onsuccess = () => res(r.result || [])); }); }
  catch { return []; }
}

export async function getRecord(entity, id) {
  if (!hasIDB) return null;
  try { return await run(entity, 'readonly', (s) => { const r = s.get(id); return new Promise(res => r.onsuccess = () => res(r.result || null)); }); }
  catch { return null; }
}

export async function upsertRecord(entity, record) {
  if (!hasIDB || !record) return;
  try { await run(entity, 'readwrite', (s) => s.put(record)); } catch {}
}

export async function removeRecord(entity, id) {
  if (!hasIDB) return;
  try { await run(entity, 'readwrite', (s) => s.delete(id)); } catch {}
}

export async function setMeta(entity, meta) {
  if (!hasIDB) return;
  try { await run(META_STORE, 'readwrite', (s) => s.put({ ...meta, entity })); } catch {}
}

export async function getMeta(entity) {
  if (!hasIDB) return null;
  try { return await run(META_STORE, 'readonly', (s) => { const r = s.get(entity); return new Promise(res => r.onsuccess = () => res(r.result || null)); }); }
  catch { return null; }
}

export async function getAllMeta() {
  if (!hasIDB) return [];
  try { return await run(META_STORE, 'readonly', (s) => { const r = s.getAll(); return new Promise(res => r.onsuccess = () => res(r.result || [])); }); }
  catch { return []; }
}

export { ENTITIES };