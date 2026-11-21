import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

// Vincula automaticamente la cuenta del usuario con su farmacia al iniciar sesion.
// Busca solicitudes convertidas con su email y actualiza su pharmacy_id si aun no lo tiene.
export default async function(req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'No autorizado' }, { status: 401 });

    // Si ya tiene pharmacy_id, no hacer nada
    const existingPharmacyId = user.data?.pharmacy_id || user.pharmacy_id;
    if (existingPharmacyId) {
      return Response.json({ linked: true, pharmacy_id: existingPharmacyId, already: true });
    }

    if (!user.email) {
      return Response.json({ linked: false, reason: 'Sin email' });
    }

    // Buscar solicitudes convertidas con el email del usuario (service role: RLS admin)
    const leads = await base44.asServiceRole.entities.PharmacyLead.filter({
      email: user.email.toLowerCase(),
      status: 'convertido',
    });

    // Alta directa o asistida: la ficha ya existe con este correo de contacto
    if (!leads || leads.length === 0) {
      const pharmacies = await base44.asServiceRole.entities.Pharmacy.filter({
        email: user.email.toLowerCase(),
      });
      const pending = (pharmacies || []).find((p: any) => p.estado !== 'rechazada');
      if (!pending) return Response.json({ linked: false, reason: 'No hay farmacia con este correo' });
      await base44.auth.updateMe({ pharmacy_id: pending.id });
      return Response.json({ linked: true, pharmacy_id: pending.id });
    }

    const lead = leads[0];
    if (!lead.pharmacy_id) {
      return Response.json({ linked: false, reason: 'Solicitud sin farmacia asignada' });
    }

    // Vincular la cuenta del usuario con la farmacia
    await base44.auth.updateMe({ pharmacy_id: lead.pharmacy_id });

    return Response.json({ linked: true, pharmacy_id: lead.pharmacy_id });
  } catch (error) {
    return Response.json({ error: error.message || 'Error interno' }, { status: 500 });
  }
}