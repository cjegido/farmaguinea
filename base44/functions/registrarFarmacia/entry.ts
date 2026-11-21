import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

// Alta de una farmacia por su responsable: crea la ficha en estado "pendiente"
// (no aparece en el buscador publico) y vincula la cuenta para que pueda cargar stock.

const norm = (v: any) => (v || '')
  .toString()
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/[^a-z0-9]/g, '');

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e: any) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'No autorizado' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const name = (body.name || '').trim();
    const ownerName = (body.owner_name || '').trim();
    const phone = (body.phone || '').trim();
    const city = (body.city || '').trim();
    const address = (body.address || '').trim();

    if (!name || !ownerName) {
      return Response.json({ error: 'Indica el nombre de la farmacia y del farmacéutico titular' }, { status: 400 });
    }
    if (!phone) return Response.json({ error: 'Falta el teléfono de contacto' }, { status: 400 });
    if (!city || !address) return Response.json({ error: 'Faltan la ciudad o la dirección' }, { status: 400 });
    if (!body.health_permit_url) {
      return Response.json({ error: 'Falta la foto del permiso sanitario' }, { status: 400 });
    }

    const currentPharmacyId = user.data?.pharmacy_id || user.pharmacy_id;
    if (currentPharmacyId) {
      const linked = await base44.asServiceRole.entities.Pharmacy
        .get(currentPharmacyId)
        .catch(() => null);
      if (linked) {
        return Response.json({ error: 'Tu cuenta ya gestiona una farmacia' }, { status: 400 });
      }
    }

    // Evitar farmacias duplicadas con el mismo nombre en la misma ciudad
    const sameCity = await base44.asServiceRole.entities.Pharmacy.filter({ city });
    const duplicate = (sameCity || []).find(
      (p: any) => norm(p.name) === norm(name) && p.estado !== 'rechazada'
    );
    if (duplicate) {
      return Response.json(
        { error: 'Ya hay una farmacia registrada con ese nombre en tu ciudad. Escribe a soporte si es la tuya.' },
        { status: 409 }
      );
    }

    const tipos = ['farmacia', 'laboratorio', 'centro_salud'];
    const tipoEstablecimiento = tipos.includes(body.tipo_establecimiento) ? body.tipo_establecimiento : 'farmacia';
    const servicios = Array.isArray(body.servicios) ? body.servicios.slice(0, 40) : [];
    const invitacionCodigo = (body.invitacion_codigo || '').toString().trim().toLowerCase().slice(0, 12);
    const now = new Date().toISOString();
    const pharmacy = await base44.asServiceRole.entities.Pharmacy.create({
      name,
      tipo_establecimiento: tipoEstablecimiento,
      owner_name: ownerName,
      phone,
      whatsapp: (body.whatsapp || phone).trim(),
      email: (body.email || user.email || '').trim().toLowerCase(),
      city,
      street: (body.street || '').trim(),
      address,
      reference_point: (body.reference_point || '').trim(),
      latitude: typeof body.latitude === 'number' ? body.latitude : undefined,
      longitude: typeof body.longitude === 'number' ? body.longitude : undefined,
      weekly_schedule: body.weekly_schedule || {},
      duty_shifts: Array.isArray(body.duty_shifts) ? body.duty_shifts : [],
      is_24h: !!body.is_24h,
      license_number: (body.license_number || '').trim(),
      facade_photo_url: body.facade_photo_url || '',
      estado: 'pendiente',
      verified: false,
      allow_resubmit: true,
      submitted_at: now,
      es_prueba: false,
      invitacion_codigo: invitacionCodigo || undefined,
    });

    await base44.asServiceRole.entities.DocumentoFarmacia.create({
      farmacia_id: pharmacy.id,
      tipo: 'permiso_sanitario',
      file_uri: body.health_permit_url,
      numero_licencia: (body.license_number || '').trim(),
      subido_por: user.email || '',
    });

    // Servicios marcados en el paso opcional del registro
    if (servicios.length) {
      await Promise.all(servicios.map((s: any) => {
        const servicioId = (s?.servicio_id || '').toString();
        if (!servicioId) return Promise.resolve(null);
        const precio = Number(s?.precio_xaf);
        return base44.asServiceRole.entities.ServicioFarmacia.create({
          farmacia_id: pharmacy.id,
          servicio_id: servicioId,
          disponible: 'si',
          precio_xaf: Number.isFinite(precio) && precio > 0 ? precio : undefined,
          fecha_actualizacion: now,
        }).catch(() => null);
      }));
    }

    // La invitación queda marcada como registrada
    if (invitacionCodigo) {
      const invitaciones = await base44.asServiceRole.entities.Invitacion
        .filter({ codigo: invitacionCodigo })
        .catch(() => []);
      const invitacion = (invitaciones || [])[0];
      if (invitacion) {
        await base44.asServiceRole.entities.Invitacion.update(invitacion.id, {
          estado: 'registrada',
          farmacia_registrada_id: pharmacy.id,
          farmacia_nombre: name,
        }).catch(() => null);
      }
    }

    await base44.auth.updateMe({ pharmacy_id: pharmacy.id });

    return Response.json({ success: true, pharmacy_id: pharmacy.id, estado: pharmacy.estado });
  } catch (error: any) {
    return Response.json({ error: error.message || 'Error interno' }, { status: 500 });
  }
}