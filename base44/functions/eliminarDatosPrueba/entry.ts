import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { requireAdmin } from '../../shared/adminAuth.ts';

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const gate = await requireAdmin(base44);
    if (gate.error) return gate.error;

    const sr = base44.asServiceRole;
    const counts = {};

    // Primero identificamos las farmacias de prueba para limpiar sus dependencias
    const farmacias = await sr.entities.Pharmacy.list();
    const idsPrueba = farmacias.filter((p) => p.es_prueba === true).map((p) => p.id);

    if (idsPrueba.length) {
      const movimientos = await sr.entities.StockMovement.deleteMany({ pharmacy_id: { $in: idsPrueba } });
      counts.StockMovement = movimientos?.deleted || 0;
      const suscripciones = await sr.entities.PharmacySubscription.deleteMany({ pharmacy_id: { $in: idsPrueba } });
      counts.PharmacySubscription = suscripciones?.deleted || 0;
    }

    const orden = ['StockItem', 'StockFarmacia', 'Medicine', 'CatalogoMaestro', 'Pharmacy'];
    for (const nombre of orden) {
      const res = await sr.entities[nombre].deleteMany({ es_prueba: true });
      counts[nombre] = res?.deleted || 0;
    }

    return Response.json({ ok: true, counts });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}