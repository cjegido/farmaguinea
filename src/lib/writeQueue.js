// Cola de escrituras pendientes (localStorage) + sincronizacion ordenada al reconectar.
import { base44 } from '@/api/base44Client';
import * as db from '@/lib/offlineDb';

const QUEUE_KEY = 'farmaguinea_write_queue';

export function getQueue() {
  try { return JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]'); } catch { return []; }
}
function saveQueue(q) { localStorage.setItem(QUEUE_KEY, JSON.stringify(q)); }

export function enqueue(op) {
  const q = getQueue();
  q.push(op);
  saveQueue(q);
  return q.length;
}

export function removeAt(index) {
  const q = getQueue();
  q.splice(index, 1);
  saveQueue(q);
}

export function clearQueue() {
  localStorage.removeItem(QUEUE_KEY);
}

// Reenvia todas las operaciones encoladas contra la API en orden.
// Las que fallan se conservan en la cola para reintentar.
export async function flush() {
  const q = getQueue();
  if (q.length === 0) return { sent: 0, failed: 0 };
  const failed = [];
  for (const op of q) {
    try {
      if (op.op === 'create') {
        const rec = await base44.entities[op.entity].create(op.data);
        if (op.tempId) await db.removeRecord(op.entity, op.tempId);
        await db.upsertRecord(op.entity, rec);
      } else if (op.op === 'update') {
        const rec = await base44.entities[op.entity].update(op.id, op.data);
        await db.upsertRecord(op.entity, rec);
      } else if (op.op === 'delete') {
        await base44.entities[op.entity].delete(op.id);
        await db.removeRecord(op.entity, op.id);
      }
    } catch (e) {
      failed.push(op);
    }
  }
  saveQueue(failed);
  return { sent: q.length - failed.length, failed: failed.length };
}