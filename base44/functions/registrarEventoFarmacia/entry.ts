import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

// Registra eventos agregados por dia (apariciones en busquedas y clics de contacto).
// Un solo registro por farmacia + tipo + medicamento + dia, con contador.

const TIPOS = ['aparicion_busqueda', 'clic_llamar', 'clic_whatsapp', 'clic_como_llegar', 'busqueda_sin_stock'];

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e: any) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'No autorizado' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const crudos = Array.isArray(body.eventos) ? body.eventos.slice(0, 60) : [];
    const dia = new Date().toISOString().slice(0, 10);

    const limpios: any[] = [];
    const vistos = new Set<string>();
    for (const ev of crudos) {
      const farmaciaId = String(ev?.farmacia_id || '').trim();
      const tipo = String(ev?.tipo || '');
      if (!farmaciaId || !TIPOS.includes(tipo)) continue;
      const medId = String(ev?.medicamento_id || '').trim();
      const clave = `${farmaciaId}|${tipo}|${medId}`;
      if (vistos.has(clave)) continue;
      vistos.add(clave);
      limpios.push({
        farmacia_id: farmaciaId,
        tipo,
        medicamento_id: medId,
        medicamento_nombre: String(ev?.medicamento_nombre || '').slice(0, 120),
      });
    }
    if (!limpios.length) return Response.json({ success: true, guardados: 0 });

    const db = base44.asServiceRole.entities;
    const farmaciaIds = [...new Set(limpios.map((e) => e.farmacia_id))];
    const existentes = await db.EventoFarmacia.filter({ dia, farmacia_id: { $in: farmaciaIds } });

    const mapa = new Map<string, any>();
    for (const row of existentes || []) {
      mapa.set(`${row.farmacia_id}|${row.tipo}|${row.medicamento_id || ''}`, row);
    }

    const nuevos: any[] = [];
    const cambios: any[] = [];
    for (const ev of limpios) {
      const clave = `${ev.farmacia_id}|${ev.tipo}|${ev.medicamento_id}`;
      const previo = mapa.get(clave);
      if (previo) cambios.push({ id: previo.id, veces: Number(previo.veces || 0) + 1 });
      else nuevos.push({ ...ev, dia, veces: 1 });
    }

    if (cambios.length) await db.EventoFarmacia.bulkUpdate(cambios);
    if (nuevos.length) await db.EventoFarmacia.bulkCreate(nuevos);

    return Response.json({ success: true, guardados: nuevos.length + cambios.length });
  } catch (error: any) {
    return Response.json({ error: error.message || 'Error interno' }, { status: 500 });
  }
}