import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

// Acciones de administracion sobre farmacias: alta asistida, aprobacion,
// rechazo con motivo, suspension, reactivacion, notas internas y permiso de reenvio.

const ACTIONS = ['crear', 'aprobar', 'rechazar', 'suspender', 'reactivar', 'notas', 'permitir_reenvio'];

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e: any) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'No autorizado' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Solo administradores' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const action = body.action;
    if (!ACTIONS.includes(action)) return Response.json({ error: 'Accion no valida' }, { status: 400 });

    const db = base44.asServiceRole.entities;

    // Alta asistida: el administrador crea la farmacia en nombre del propietario
    if (action === 'crear') {
      const name = (body.name || '').trim();
      if (!name) return Response.json({ error: 'Indica el nombre de la farmacia' }, { status: 400 });
      const estado = body.estado === 'verificada' ? 'verificada' : 'pendiente';
      const pharmacy = await db.Pharmacy.create({
        name,
        owner_name: (body.owner_name || '').trim(),
        phone: (body.phone || '').trim(),
        whatsapp: (body.whatsapp || body.phone || '').trim(),
        email: (body.email || '').trim().toLowerCase(),
        city: (body.city || '').trim(),
        street: (body.street || '').trim(),
        address: (body.address || '').trim() || 'Dirección por completar',
        reference_point: (body.reference_point || '').trim(),
        license_number: (body.license_number || '').trim(),
        estado,
        verified: estado === 'verificada',
        allow_resubmit: true,
        admin_notes: (body.admin_notes || '').trim(),
        submitted_at: new Date().toISOString(),
        es_prueba: false,
      });
      return Response.json({ success: true, pharmacy_id: pharmacy.id, estado: pharmacy.estado });
    }

    const id = body.pharmacy_id;
    if (!id) return Response.json({ error: 'Falta la farmacia' }, { status: 400 });
    const pharmacy = await db.Pharmacy.get(id).catch((e: any) => (e.status === 404 ? null : Promise.reject(e)));
    if (!pharmacy) return Response.json({ error: 'Farmacia no encontrada' }, { status: 404 });

    if (action === 'aprobar' || action === 'reactivar') {
      const updated = await db.Pharmacy.update(id, {
        estado: 'verificada',
        verified: true,
        rejection_reason: '',
      });
      // Si la farmacia llegó por una invitación, esa invitación queda verificada
      if (pharmacy.invitacion_codigo) {
        const invitaciones = await db.Invitacion
          .filter({ codigo: pharmacy.invitacion_codigo })
          .catch(() => []);
        const invitacion = (invitaciones || [])[0];
        if (invitacion) {
          await db.Invitacion.update(invitacion.id, {
            estado: 'verificada',
            farmacia_registrada_id: id,
            farmacia_nombre: pharmacy.name || invitacion.farmacia_nombre || '',
          }).catch(() => null);
        }
      }
      return Response.json({ success: true, estado: updated.estado });
    }

    if (action === 'rechazar') {
      const motivo = (body.motivo || '').trim();
      if (!motivo) return Response.json({ error: 'Escribe el motivo del rechazo' }, { status: 400 });
      const updated = await db.Pharmacy.update(id, {
        estado: 'rechazada',
        verified: false,
        rejection_reason: motivo,
        allow_resubmit: body.allow_resubmit !== false,
      });
      return Response.json({ success: true, estado: updated.estado });
    }

    if (action === 'suspender') {
      const updated = await db.Pharmacy.update(id, {
        estado: 'suspendida',
        verified: false,
      });
      return Response.json({ success: true, estado: updated.estado });
    }

    if (action === 'notas') {
      await db.Pharmacy.update(id, { admin_notes: (body.admin_notes || '').trim() });
      return Response.json({ success: true });
    }

    // permitir_reenvio: el administrador decide si una farmacia rechazada puede corregir
    await db.Pharmacy.update(id, { allow_resubmit: body.allow_resubmit !== false });
    return Response.json({ success: true });
  } catch (error: any) {
    return Response.json({ error: error.message || 'Error interno' }, { status: 500 });
  }
}