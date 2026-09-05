// Proxy cache-aware que sustituye a base44.entities: misma forma (list/filter/get/create/update/delete)
// pero con fallback a IndexedDB offline y aplicacion optimista + cola de escrituras.
import { base44 } from '@/api/base44Client';
import * as db from '@/lib/offlineDb';
import * as writeQueue from '@/lib/writeQueue';

export const TTL_MS = 72 * 60 * 60 * 1000;

function clientFilter(records, query) {
  if (!query || Object.keys(query).length === 0) return records;
  return records.filter(r => Object.keys(query).every(k => {
    const q = query[k];
    if (q && typeof q === 'object' && q.$in) return Array.isArray(q.$in) && q.$in.includes(r[k]);
    return r[k] === q;
  }));
}

export async function isEntityStale(entity) {
  const meta = await db.getMeta(entity);
  if (!meta || !meta.timestamp) return true;
  return Date.now() - meta.timestamp > TTL_MS;
}

function makeEntity(name) {
  return {
    async list(sort, limit) {
      if (navigator.onLine) {
        try {
          const records = await base44.entities[name].list(sort, limit);
          await db.setCollection(name, records);
          return records;
        } catch (e) { /* caer al caché */ }
      }
      return db.getCollection(name);
    },
    async filter(query, sort, limit) {
      if (navigator.onLine) {
        try {
          const records = await base44.entities[name].filter(query, sort, limit);
          for (const r of records) await db.upsertRecord(name, r);
          return records;
        } catch (e) { /* caer al caché */ }
      }
      const cached = await db.getCollection(name);
      return clientFilter(cached, query);
    },
    async get(id) {
      if (navigator.onLine) {
        try {
          const rec = await base44.entities[name].get(id);
          if (rec) await db.upsertRecord(name, rec);
          return rec;
        } catch (e) { /* caer al caché */ }
      }
      return db.getRecord(name, id);
    },
    async create(data) {
      if (navigator.onLine) {
        try {
          const rec = await base44.entities[name].create(data);
          await db.upsertRecord(name, rec);
          return rec;
        } catch (e) { /* caer a modo offline */ }
      }
      const tempId = 'tmp_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
      const tempRec = { ...data, id: tempId, created_date: new Date().toISOString(), updated_date: new Date().toISOString() };
      await db.upsertRecord(name, tempRec);
      writeQueue.enqueue({ entity: name, op: 'create', data, tempId });
      return tempRec;
    },
    async update(id, data) {
      if (navigator.onLine) {
        try {
          const rec = await base44.entities[name].update(id, data);
          await db.upsertRecord(name, rec);
          return rec;
        } catch (e) { /* caer a modo offline */ }
      }
      const existing = await db.getRecord(name, id) || { id };
      const updated = { ...existing, ...data, updated_date: new Date().toISOString() };
      await db.upsertRecord(name, updated);
      writeQueue.enqueue({ entity: name, op: 'update', id, data });
      return updated;
    },
    async delete(id) {
      if (navigator.onLine) {
        try {
          await base44.entities[name].delete(id);
          await db.removeRecord(name, id);
          return true;
        } catch (e) { /* caer a modo offline */ }
      }
      await db.removeRecord(name, id);
      writeQueue.enqueue({ entity: name, op: 'delete', id });
      return true;
    },
  };
}

export const store = {};
for (const name of db.ENTITIES) store[name] = makeEntity(name);

// Descarga en segundo plano todas las entidades para llenar el caché.
export async function prefetchAll() {
  const results = await Promise.allSettled(db.ENTITIES.map(async (name) => {
    try {
      const records = await base44.entities[name].list();
      await db.setCollection(name, records);
      return { entity: name, count: records.length };
    } catch (e) {
      return { entity: name, error: true };
    }
  }));
  return results;
}

export async function getStaleEntities() {
  const stale = [];
  for (const name of db.ENTITIES) {
    if (await isEntityStale(name)) stale.push(name);
  }
  return stale;
}

export async function getLastSync() {
  const metas = await db.getAllMeta();
  if (!metas.length) return null;
  const ts = Math.min(...metas.map(m => m.timestamp || 0).filter(Boolean));
  return ts ? new Date(ts) : null;
}