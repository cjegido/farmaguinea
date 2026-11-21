import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Estadísticas de servicios para la farmacia: búsquedas por servicio en su ciudad
// y servicios que le buscaron sin que los ofrezca.
export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e: any) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'No autorizado' }, { status: 401 });

    const pharmacyId = user.data?.pharmacy_id || user.pharmacy_id;
    if (!pharmacyId) {
      return Response.json({ error: 'Inicia sesión con la cuenta de tu farmacia para ver estas estadísticas.' }, { status: 400 });
    }

    const pharmacy = await base44.asServiceRole.entities.Pharmacy
      .get(pharmacyId)
      .catch((e: any) => (e.status === 404 ? null : Promise.reject(e)));
    if (!pharmacy) return Response.json({ error: 'Farmacia no encontrada' }, { status: 404 });

    const ciudad = (pharmacy.city || '').trim();
    const [busquedas, ofertas, catalogo] = await Promise.all([
      ciudad ? base44.asServiceRole.entities.BusquedaServicio.filter({ ciudad }) : Promise.resolve([]),
      base44.asServiceRole.entities.ServicioFarmacia.filter({ farmacia_id: pharmacyId }),
      base44.asServiceRole.entities.CatalogoServicios.list(),
    ]);

    const nombres: Record<string, string> = {};
    for (const s of catalogo || []) nombres[s.id] = s.nombre;

    const ofrecidos = new Set(
      (ofertas || []).filter((o: any) => o.disponible !== 'no').map((o: any) => o.servicio_id)
    );

    const totales: Record<string, number> = {};
    for (const b of busquedas || []) {
      const id = b.servicio_id;
      if (!id) continue;
      totales[id] = (totales[id] || 0) + (Number(b.veces) || 1);
      if (b.servicio_nombre && !nombres[id]) nombres[id] = b.servicio_nombre;
    }

    const filas = Object.entries(totales)
      .map(([id, veces]) => ({
        servicio_id: id,
        nombre: nombres[id] || 'Servicio',
        busquedas: veces,
        ofreces: ofrecidos.has(id),
      }))
      .sort((a, b) => b.busquedas - a.busquedas);

    // Dolencias: búsquedas de esta semana en la ciudad de la farmacia
    const hoy = new Date();
    const inicioSemana = new Date(hoy);
    inicioSemana.setDate(hoy.getDate() - ((hoy.getDay() + 6) % 7));
    const desde = inicioSemana.toISOString().slice(0, 10);

    const [dolencias, eventosDolencia] = await Promise.all([
      base44.asServiceRole.entities.Dolencia.list().catch(() => []),
      ciudad
        ? base44.asServiceRole.entities.EventoDolencia.filter({ ciudad, tipo: 'busqueda', dia: { $gte: desde } }).catch(() => [])
        : Promise.resolve([]),
    ]);

    const porDolencia: Record<string, number> = {};
    for (const e of eventosDolencia || []) {
      if (!e.dolencia_id) continue;
      porDolencia[e.dolencia_id] = (porDolencia[e.dolencia_id] || 0) + 1;
    }

    const dolenciasSemana = (dolencias || [])
      .filter((d: any) => d.activo !== false && (porDolencia[d.id] || 0) > 0)
      .map((d: any) => ({
        dolencia_id: d.id,
        nombre: d.nombre,
        busquedas: porDolencia[d.id] || 0,
        ofrece_test: (d.servicios_relacionados || []).some((id: string) => ofrecidos.has(id)),
      }))
      .sort((a: any, b: any) => b.busquedas - a.busquedas);

    return Response.json({
      ciudad,
      total: filas.reduce((n, f) => n + f.busquedas, 0),
      filas,
      noOfreces: filas.filter((f) => !f.ofreces),
      dolencias: dolenciasSemana,
    });
  } catch (error: any) {
    return Response.json({ error: error.message || 'Error interno' }, { status: 500 });
  }
}