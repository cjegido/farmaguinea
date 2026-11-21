// Cola local de cambios de stock: cada cambio se guarda en el dispositivo y se
// envia al servidor cuando hay conexion. Un solo cambio pendiente por medicamento.
import { base44 } from '@/api/base44Client';

const KEY = 'fg_stock_pendientes';
const listeners = new Set();

export function getPending() {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
}

function guardar(lista) {
  try { localStorage.setItem(KEY, JSON.stringify(lista)); } catch { /* almacenamiento lleno */ }
  listeners.forEach((fn) => fn(lista));
}

export function subscribe(fn) {
  listeners.add(fn);
  fn(getPending());
  return () => listeners.delete(fn);
}

export function pendingCount() {
  return getPending().length;
}

// cambio: { farmacia_id, medicamento_id, stock_id, disponible, precio_xaf, fecha_actualizacion }
export function queueChange(cambio) {
  const lista = getPending().filter(
    (c) => !(c.farmacia_id === cambio.farmacia_id && c.medicamento_id === cambio.medicamento_id)
  );
  lista.push(cambio);
  guardar(lista);
}

function aArray(res) {
  if (Array.isArray(res)) return res;
  return res?.items || [];
}

// Envia los cambios pendientes en orden. Los que fallan quedan en la cola.
export async function flushStock() {
  const lista = getPending();
  if (!lista.length) return { sent: 0, failed: 0 };
  if (typeof navigator !== 'undefined' && !navigator.onLine) return { sent: 0, failed: lista.length };

  const fallidos = [];
  for (const cambio of lista) {
    const datos = {
      disponible: cambio.disponible,
      precio_xaf: Number(cambio.precio_xaf) || 0,
      fecha_actualizacion: cambio.fecha_actualizacion,
      actualizado_por: cambio.actualizado_por || '',
      origen: 'panel',
      es_prueba: false,
    };
    try {
      if (cambio.stock_id) {
        await base44.entities.StockFarmacia.update(cambio.stock_id, datos);
      } else {
        const previos = aArray(await base44.entities.StockFarmacia.filter({
          farmacia_id: cambio.farmacia_id,
          medicamento_id: cambio.medicamento_id,
        }));
        if (previos.length) await base44.entities.StockFarmacia.update(previos[0].id, datos);
        else await base44.entities.StockFarmacia.create({
          farmacia_id: cambio.farmacia_id,
          medicamento_id: cambio.medicamento_id,
          ...datos,
        });
      }
    } catch {
      fallidos.push(cambio);
    }
  }
  guardar(fallidos);
  return { sent: lista.length - fallidos.length, failed: fallidos.length };
}