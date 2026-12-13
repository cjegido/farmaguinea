import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { requireAdmin } from '../../shared/adminAuth.ts';

const ACCIONES = ['aprobar', 'fusionar', 'rechazar'];

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const gate = await requireAdmin(base44);
    if (gate.error) return gate.error;

    const { solicitud_id, accion, medicamento_id, nota } = await req.json().catch(() => ({}));
    if (!solicitud_id || !ACCIONES.includes(accion)) {
      return Response.json({ error: 'solicitud_id y accion validos son obligatorios' }, { status: 400 });
    }

    const sr = base44.asServiceRole;
    const solicitud = await sr.entities.SolicitudMedicamento.get(solicitud_id)
      .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!solicitud) return Response.json({ error: 'Solicitud no encontrada' }, { status: 404 });

    if (accion === 'rechazar') {
      await sr.entities.SolicitudMedicamento.update(solicitud_id, {
        estado: 'rechazada',
        nota_admin: nota || '',
      });
      return Response.json({ ok: true, estado: 'rechazada' });
    }

    if (accion === 'fusionar') {
      if (!medicamento_id) return Response.json({ error: 'medicamento_id es obligatorio para fusionar' }, { status: 400 });
      await sr.entities.SolicitudMedicamento.update(solicitud_id, {
        estado: 'fusionada',
        medicamento_id,
        nota_admin: nota || '',
      });
      return Response.json({ ok: true, estado: 'fusionada', medicamento_id });
    }

    const creado = await sr.entities.CatalogoMaestro.create({
      nombre_comercial: solicitud.nombre_comercial,
      principio_activo: (solicitud.principio_activo || '')
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean),
      concentracion: solicitud.concentracion || '',
      forma: solicitud.forma || 'otro',
      categoria: 'otros',
      activo: true,
      es_prueba: false,
    });

    await sr.entities.SolicitudMedicamento.update(solicitud_id, {
      estado: 'aprobada',
      medicamento_id: creado.id,
      nota_admin: nota || '',
    });

    return Response.json({ ok: true, estado: 'aprobada', medicamento_id: creado.id });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}