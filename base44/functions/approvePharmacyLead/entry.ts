import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

export default async function(req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'No autorizado' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Solo administradores pueden gestionar solicitudes' }, { status: 403 });

    const body = await req.json();
    const { lead_id, action, email } = body;

    if (!lead_id) return Response.json({ error: 'Falta el ID de la solicitud' }, { status: 400 });
    if (!action || !['approve', 'reject'].includes(action)) {
      return Response.json({ error: 'Acción no valida' }, { status: 400 });
    }

    const lead = await base44.asServiceRole.entities.PharmacyLead.get(lead_id);
    if (!lead) return Response.json({ error: 'Solicitud no encontrada' }, { status: 404 });

    // RECHAZAR
    if (action === 'reject') {
      await base44.asServiceRole.entities.PharmacyLead.update(lead_id, { status: 'rechazado' });
      return Response.json({ success: true, status: 'rechazado' });
    }

    // APROBAR — idempotencia: si ya fue convertida, no duplicar
    if (lead.status === 'convertido' && lead.pharmacy_id) {
      return Response.json({ success: true, already_converted: true, pharmacy_id: lead.pharmacy_id });
    }

    // Validar email (obligatorio para aprobar)
    const finalEmail = (email || lead.email || '').trim().toLowerCase();
    if (!finalEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(finalEmail)) {
      return Response.json({ error: 'Se requiere un email valido para aprobar la solicitud' }, { status: 400 });
    }

    // Crear el perfil publico de la farmacia
    const pharmacy = await base44.asServiceRole.entities.Pharmacy.create({
      name: lead.pharmacy_name,
      address: lead.city || 'Direccion por completar',
      city: lead.city,
      phone: lead.phone,
      email: finalEmail,
      health_permit_url: lead.health_permit_url || '',
      verified: false,
    });

    // Invitar al responsable por email (flujo seguro de Base44)
    let invited = false;
    let inviteError = null;
    try {
      await base44.users.inviteUser(finalEmail, 'user');
      invited = true;
    } catch (err) {
      inviteError = err.message || String(err);
      // Si el usuario ya existe, continuamos — se vinculara al iniciar sesion
    }

    // Marcar la solicitud como convertida con el ID de la farmacia creada
    await base44.asServiceRole.entities.PharmacyLead.update(lead_id, {
      status: 'convertido',
      pharmacy_id: pharmacy.id,
      email: finalEmail,
    });

    return Response.json({
      success: true,
      pharmacy_id: pharmacy.id,
      invited,
      inviteError,
    });
  } catch (error) {
    return Response.json({ error: error.message || 'Error interno' }, { status: 500 });
  }
}