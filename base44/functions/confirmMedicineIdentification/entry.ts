import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';

// Normaliza texto: minusculas, sin acentos, sin espacios extra
function normalizeText(text) {
  return (text || '')
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    let body = {};
    try { body = await req.json(); } catch {}
    const { search_term, medicine_data, source, existing_id } = body || {};

    if (!existing_id && !medicine_data) {
      return Response.json({ error: 'Se requiere medicine_data o existing_id' }, { status: 400 });
    }

    let medicineId = existing_id || null;
    let finalName = medicine_data?.name || '';

    // 1. Crear Medicine si no hay existing_id
    if (!medicineId && medicine_data) {
      const payload = { ...medicine_data };
      // Limpiar campos nulos
      for (const k of Object.keys(payload)) {
        if (payload[k] === null || payload[k] === undefined) delete payload[k];
      }
      const created = await base44.entities.Medicine.create(payload);
      medicineId = created.id;
      finalName = created.name || finalName;
    }

    // 2. Guardar sinonimo si el termino de busqueda difiere del nombre del medicamento
    if (search_term && finalName) {
      const normalizedTerm = normalizeText(search_term);
      const normalizedName = normalizeText(finalName);
      if (normalizedTerm && normalizedName && normalizedTerm !== normalizedName) {
        const existing = await base44.entities.MedicineSynonym.filter({ term_normalized: normalizedTerm });
        if (existing && existing.length > 0) {
          // Ya existe: incrementar contador y actualizar medicine_id por si cambio
          await base44.entities.MedicineSynonym.update(existing[0].id, {
            confirmed_count: (existing[0].confirmed_count || 1) + 1,
            medicine_id: medicineId,
          });
        } else {
          await base44.entities.MedicineSynonym.create({
            term: search_term.trim(),
            term_normalized: normalizedTerm,
            medicine_id: medicineId,
            confirmed_count: 1,
          });
        }
      }
    }

    // 3. Incrementar confirmed_hits para la fuente externa
    if (source && !['local_database', 'synonym', 'manual'].includes(source)) {
      const sourceHits = await base44.entities.SourceHit.filter({ source });
      if (sourceHits && sourceHits.length > 0) {
        const hit = sourceHits[0];
        await base44.entities.SourceHit.update(hit.id, {
          confirmed_hits: (hit.confirmed_hits || 0) + 1,
          last_hit_date: new Date().toISOString(),
        });
      } else {
        await base44.entities.SourceHit.create({
          source,
          hits: 0,
          confirmed_hits: 1,
          last_hit_date: new Date().toISOString(),
        });
      }
    }

    return Response.json({ medicine_id: medicineId, success: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});