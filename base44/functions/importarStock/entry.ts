import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

// Alta masiva de stock para la farmacia de la cuenta: crea o actualiza cada
// medicamento del catalogo en una sola llamada.

const DISPONIBLES = ['si', 'pocas', 'no'];

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e: any) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'No autorizado' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const filas = Array.isArray(body.filas) ? body.filas.slice(0, 300) : [];
    if (!filas.length) return Response.json({ error: 'Sin filas que importar' }, { status: 400 });

    const isAdmin = user.role === 'admin';
    const pharmacyId = isAdmin && body.pharmacy_id
      ? body.pharmacy_id
      : (user.data?.pharmacy_id || user.pharmacy_id);
    if (!pharmacyId) return Response.json({ error: 'Tu cuenta no gestiona ninguna farmacia' }, { status: 403 });

    const db = base44.asServiceRole.entities;
    const pharmacy = await db.Pharmacy.get(pharmacyId).catch((e: any) => (e.status === 404 ? null : Promise.reject(e)));
    if (!pharmacy) return Response.json({ error: 'Tu cuenta no gestiona ninguna farmacia' }, { status: 403 });

    const existentes = await db.StockFarmacia.filter({ farmacia_id: pharmacyId });
    const porMedicamento: Record<string, any> = {};
    for (const row of existentes || []) porMedicamento[row.medicamento_id] = row;

    const ahora = new Date().toISOString();
    const origen = ['panel', 'importacion', 'whatsapp', 'admin'].includes(body.origen) ? body.origen : 'importacion';

    const nuevos: any[] = [];
    const cambios: any[] = [];
    const vistos = new Set<string>();

    for (const fila of filas) {
      const medId = String(fila?.medicamento_id || '').trim();
      if (!medId || vistos.has(medId)) continue;
      vistos.add(medId);
      const disponible = DISPONIBLES.includes(fila.disponible) ? fila.disponible : 'si';
      const precio = Number(fila.precio_xaf);
      const datos = {
        disponible,
        precio_xaf: Number.isFinite(precio) && precio > 0 ? Math.round(precio) : 0,
        fecha_actualizacion: ahora,
        actualizado_por: user.email || '',
        origen,
        es_prueba: false,
      };
      const previo = porMedicamento[medId];
      if (previo) cambios.push({ id: previo.id, ...datos });
      else nuevos.push({ farmacia_id: pharmacyId, medicamento_id: medId, ...datos });
    }

    if (cambios.length) await db.StockFarmacia.bulkUpdate(cambios);
    if (nuevos.length) await db.StockFarmacia.bulkCreate(nuevos);

    return Response.json({ success: true, creados: nuevos.length, actualizados: cambios.length });
  } catch (error: any) {
    return Response.json({ error: error.message || 'Error interno' }, { status: 500 });
  }
}