import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

// Enlaces de invitación: la página /unete pide la información de un código y
// el dispositivo consulta el estado de las invitaciones que ha repartido.

const CODIGO_RE = /^[a-z0-9]{4,12}$/;

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const db = base44.asServiceRole.entities;

    // Estado de las invitaciones de un dispositivo (solo datos públicos)
    if (body.accion === 'mis') {
      const codigos = (Array.isArray(body.codigos) ? body.codigos : [])
        .map((c: any) => (c || '').toString().trim().toLowerCase())
        .filter((c: string) => CODIGO_RE.test(c))
        .slice(0, 20);
      if (!codigos.length) return Response.json({ invitaciones: [] });

      const encontradas = await db.Invitacion.filter({ codigo: { $in: codigos } });
      const invitaciones = (encontradas || []).map((i: any) => ({
        codigo: i.codigo,
        estado: i.estado || 'enviada',
        aperturas: Number(i.aperturas) || 0,
        farmacia_nombre: i.farmacia_nombre || '',
        farmacia_registrada_id: i.farmacia_registrada_id || '',
      }));
      return Response.json({ invitaciones });
    }

    // La farmacia abre el enlace: se cuenta la apertura y se devuelve el contexto
    const codigo = (body.codigo || '').toString().trim().toLowerCase();
    let invitacion: any = null;
    if (CODIGO_RE.test(codigo)) {
      const lista = await db.Invitacion.filter({ codigo });
      invitacion = (lista || [])[0] || null;
      if (invitacion) {
        const aperturas = Math.min((Number(invitacion.aperturas) || 0) + 1, 100000);
        await db.Invitacion.update(invitacion.id, {
          aperturas,
          ultima_apertura: new Date().toISOString(),
          estado: invitacion.estado === 'enviada' ? 'abierta' : invitacion.estado,
        }).catch(() => null);
      }
    }

    const ciudad = (invitacion?.ciudad || body.ciudad || '').toString().trim();
    let busquedas = 0;
    if (ciudad) {
      const ahora = new Date();
      const primerDia = new Date(Date.UTC(ahora.getUTCFullYear(), ahora.getUTCMonth(), 1)).toISOString().slice(0, 10);
      const filas = await db.BusquedaMedicamento.filter({ ciudad, dia: { $gte: primerDia } });
      busquedas = (filas || []).length;
    }

    return Response.json({
      valida: !!invitacion,
      ciudad,
      farmacia_nombre: invitacion?.farmacia_nombre || '',
      busquedas_mes: busquedas,
    });
  } catch (error: any) {
    return Response.json({ error: error.message || 'Error interno' }, { status: 500 });
  }
}