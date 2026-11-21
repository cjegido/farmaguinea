import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

// Renueva en un toque la fecha de actualizacion de todo el stock de la farmacia.

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e: any) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'No autorizado' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const isAdmin = user.role === 'admin';
    const pharmacyId = isAdmin && body.pharmacy_id
      ? body.pharmacy_id
      : (user.data?.pharmacy_id || user.pharmacy_id);
    if (!pharmacyId) return Response.json({ error: 'Tu cuenta no gestiona ninguna farmacia' }, { status: 403 });

    const db = base44.asServiceRole.entities;
    const pharmacy = await db.Pharmacy.get(pharmacyId).catch((e: any) => (e.status === 404 ? null : Promise.reject(e)));
    if (!pharmacy) return Response.json({ error: 'Tu cuenta no gestiona ninguna farmacia' }, { status: 403 });

    const ahora = new Date().toISOString();
    const res = await db.StockFarmacia.updateMany(
      { farmacia_id: pharmacyId },
      { $set: { fecha_actualizacion: ahora, actualizado_por: user.email || '', origen: 'panel' } }
    );

    return Response.json({ success: true, fecha: ahora, resultado: res });
  } catch (error: any) {
    return Response.json({ error: error.message || 'Error interno' }, { status: 500 });
  }
}