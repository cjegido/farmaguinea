import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { requireAdmin } from '../../shared/adminAuth.ts';

// Marca como datos de prueba los registros anteriores a la puesta en produccion.
// Solo toca registros sin el campo es_prueba definido.
const ENTIDADES = ['Pharmacy', 'Medicine', 'StockItem', 'StockFarmacia', 'CatalogoMaestro'];

async function enLotes(base44, nombre, ids) {
  for (let i = 0; i < ids.length; i += 400) {
    const lote = ids.slice(i, i + 400).map((id) => ({ id, es_prueba: true }));
    await base44.asServiceRole.entities[nombre].bulkUpdate(lote);
  }
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const gate = await requireAdmin(base44);
    if (gate.error) return gate.error;

    const counts = {};
    for (const nombre of ENTIDADES) {
      const rows = await base44.asServiceRole.entities[nombre].list();
      const ids = rows.filter((r) => r.es_prueba === undefined || r.es_prueba === null).map((r) => r.id);
      if (ids.length) await enLotes(base44, nombre, ids);
      counts[nombre] = ids.length;
    }

    return Response.json({ ok: true, counts });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}