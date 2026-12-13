import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { requireAdmin } from '../../shared/adminAuth.ts';

// Fusiona dos medicamentos del catalogo maestro: todos los stocks pasan al
// registro que se conserva y el otro queda desactivado (no se borra).
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const gate = await requireAdmin(base44);
    if (gate.error) return gate.error;

    const { conservar_id, eliminar_id } = await req.json().catch(() => ({}));
    if (!conservar_id || !eliminar_id || conservar_id === eliminar_id) {
      return Response.json({ error: 'conservar_id y eliminar_id son obligatorios y distintos' }, { status: 400 });
    }

    const sr = base44.asServiceRole;
    const [conservar, eliminar] = await Promise.all([
      sr.entities.CatalogoMaestro.get(conservar_id).catch((e) => (e.status === 404 ? null : Promise.reject(e))),
      sr.entities.CatalogoMaestro.get(eliminar_id).catch((e) => (e.status === 404 ? null : Promise.reject(e))),
    ]);
    if (!conservar || !eliminar) return Response.json({ error: 'Medicamento no encontrado' }, { status: 404 });

    const stocksEliminar = await sr.entities.StockFarmacia.filter({ medicamento_id: eliminar_id });
    const stocksConservar = await sr.entities.StockFarmacia.filter({ medicamento_id: conservar_id });
    const porFarmacia = new Map(stocksConservar.map((s) => [s.farmacia_id, s]));

    let movidos = 0;
    let descartados = 0;
    for (const stock of stocksEliminar) {
      const existente = porFarmacia.get(stock.farmacia_id);
      if (!existente) {
        await sr.entities.StockFarmacia.update(stock.id, { medicamento_id: conservar_id });
        movidos += 1;
        continue;
      }
      // Ya habia stock del medicamento conservado en esa farmacia: se queda el mas reciente
      const fechaNueva = new Date(stock.fecha_actualizacion || stock.updated_date || 0).getTime();
      const fechaVieja = new Date(existente.fecha_actualizacion || existente.updated_date || 0).getTime();
      if (fechaNueva > fechaVieja) {
        await sr.entities.StockFarmacia.update(existente.id, {
          disponible: stock.disponible,
          precio_xaf: stock.precio_xaf,
          fecha_actualizacion: stock.fecha_actualizacion,
          actualizado_por: stock.actualizado_por,
          origen: stock.origen,
        });
      }
      await sr.entities.StockFarmacia.delete(stock.id);
      descartados += 1;
    }

    // Stock antiguo (modelo anterior) que apuntaba al registro eliminado
    const legado = await sr.entities.StockItem.filter({ medicine_id: eliminar_id });
    if (legado.length) {
      for (let i = 0; i < legado.length; i += 400) {
        const lote = legado.slice(i, i + 400).map((s) => ({ id: s.id, medicine_id: conservar_id }));
        await sr.entities.StockItem.bulkUpdate(lote);
      }
    }

    await sr.entities.CatalogoMaestro.update(eliminar_id, {
      activo: false,
      fusionado_en: conservar_id,
    });

    return Response.json({
      ok: true,
      conservado: conservar_id,
      stocksMovidos: movidos,
      stocksDuplicadosDescartados: descartados,
      stockAntiguoMovido: legado.length,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}