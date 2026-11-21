import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

// Guardado del perfil de la propia farmacia. El estado de verificacion no se puede
// tocar desde aqui: solo cambia cuando administracion aprueba o rechaza.

const CAMPOS = [
  'name', 'owner_name', 'address', 'city', 'street', 'reference_point',
  'phone', 'whatsapp', 'email', 'description', 'is_24h', 'weekly_schedule',
  'opening_hours', 'duty_shifts', 'latitude', 'longitude', 'facade_photo_url',
  'license_number',
];

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e: any) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'No autorizado' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const isAdmin = user.role === 'admin';
    const targetId = isAdmin && body.pharmacy_id
      ? body.pharmacy_id
      : (user.data?.pharmacy_id || user.pharmacy_id);
    if (!targetId) return Response.json({ error: 'Tu cuenta no gestiona ninguna farmacia' }, { status: 403 });

    const db = base44.asServiceRole.entities;
    const pharmacy = await db.Pharmacy.get(targetId).catch((e: any) => (e.status === 404 ? null : Promise.reject(e)));
    if (!pharmacy) return Response.json({ error: 'Farmacia no encontrada' }, { status: 404 });

    const payload: any = {};
    for (const key of CAMPOS) {
      if (body[key] !== undefined) payload[key] = body[key];
    }
    if (!payload.name || !String(payload.name).trim()) {
      return Response.json({ error: 'El nombre de la farmacia es obligatorio' }, { status: 400 });
    }

    // Una farmacia rechazada puede corregir y reenviar solo si administracion lo permite
    let resent = false;
    if (pharmacy.estado === 'rechazada') {
      if (pharmacy.allow_resubmit === false) {
        return Response.json(
          { error: 'Administración ha cerrado esta solicitud. Escríbenos si crees que es un error.' },
          { status: 403 }
        );
      }
      payload.estado = 'pendiente';
      payload.submitted_at = new Date().toISOString();
      resent = true;
    }

    const updated = await db.Pharmacy.update(targetId, payload);

    // Nuevo permiso sanitario subido al corregir la solicitud
    if (body.health_permit_url) {
      await db.DocumentoFarmacia.create({
        farmacia_id: targetId,
        tipo: 'permiso_sanitario',
        file_uri: body.health_permit_url,
        numero_licencia: (body.license_number || '').trim(),
        subido_por: user.email || '',
      });
    }

    return Response.json({ success: true, resent, estado: updated.estado });
  } catch (error: any) {
    return Response.json({ error: error.message || 'Error interno' }, { status: 500 });
  }
}