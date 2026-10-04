import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';

// Normaliza cualquier fuente al schema de Medicine. null = desconocido (no inventar).
function normalizeMedicine(raw, barcode) {
  const val = (v) => (v === undefined || v === null || v === '') ? null : String(v).trim();
  return {
    name: val(raw.name),
    generic_name: val(raw.generic_name),
    active_ingredient: val(raw.active_ingredient),
    concentration: val(raw.concentration),
    forma_farmaceutica: val(raw.forma_farmaceutica) || 'otros',
    manufacturer: val(raw.manufacturer),
    pais_fabricacion: val(raw.pais_fabricacion),
    registro_sanitario: val(raw.registro_sanitario),
    codigo_nacional: val(raw.codigo_nacional),
    description: val(raw.description),
    requires_prescription: !!raw.requires_prescription,
    category: val(raw.category) || 'otros',
    barcode: val(barcode) || val(raw.barcode),
  };
}

// --- Fuente: Open Food Facts ---
// CLASIFICACION: auxiliar de parafarmacia. NO es autoridad farmaceutica.
// Util para productos no-medicamento (preservativos, geles, higiene) que la farmacia vende.
// Confianza baja: 0.5. El usuario siempre debe revisar.
async function lookupOpenFoodFacts(barcode) {
  try {
    const resp = await fetch(`https://world.openfoodfacts.org/api/v2/product/${barcode}.json`, {
      headers: { 'User-Agent': 'FarmaGuinea/1.0' },
    });
    if (!resp.ok) return null;
    const json = await resp.json();
    if (json.status !== 1 || !json.product) return null;
    const p = json.product;
    if (!p.product_name && !p.generic_name) return null;
    return normalizeMedicine({
      name: p.product_name || p.generic_name || '',
      generic_name: p.generic_name || '',
      concentration: p.quantity || '',
      manufacturer: p.brands || '',
      pais_fabricacion: p.countries || '',
      description: p.categories || '',
    }, barcode);
  } catch {
    return null;
  }
}

// --- Fuente: UPCitemdb ---
// CLASIFICACION: base de datos de codigos de barras. No farmaceutica pero mas fiable que OFF.
// Confianza media: 0.75.
async function lookupUPCitemdb(barcode) {
  try {
    const resp = await fetch(`https://api.upcitemdb.com/prod/trial/lookup?upc=${barcode}`);
    if (!resp.ok) return null;
    const json = await resp.json();
    if (json.code !== 'OK' || !json.items || json.items.length === 0) return null;
    const item = json.items[0];
    if (!item.title) return null;
    return normalizeMedicine({
      name: item.title || '',
      concentration: item.size || '',
      manufacturer: item.brand || '',
      description: item.description || item.category || '',
    }, barcode);
  } catch {
    return null;
  }
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    let body = {};
    try { body = await req.json(); } catch {}
    const { barcode, name, description } = body || {};
    const textQuery = name || description;

    if (!barcode && !textQuery) {
      return Response.json({ error: 'Se requiere barcode o name' }, { status: 400 });
    }

    // 1. Farmaguinea database — confianza alta, verificado
    if (barcode) {
      const existing = await base44.entities.Medicine.filter({ barcode });
      if (existing && existing.length > 0) {
        return Response.json({
          found: true,
          confidence: 1.0,
          source: 'local_database',
          verified: true,
          existing_id: existing[0].id,
          medicine: existing[0],
        });
      }
    }

    // 2. Fuentes externas de codigos de barras (solo para barcode, no para texto)
    if (barcode) {
      // UPCitemdb — base de datos de codigos (confianza media)
      const upc = await lookupUPCitemdb(barcode);
      if (upc && upc.name) {
        return Response.json({
          found: true,
          confidence: 0.75,
          source: 'upcitemdb',
          verified: false,
          medicine: upc,
        });
      }
      // Open Food Facts — auxiliar de parafarmacia (confianza baja, no farmaceutica)
      const off = await lookupOpenFoodFacts(barcode);
      if (off && off.name) {
        return Response.json({
          found: true,
          confidence: 0.5,
          source: 'openfoodfacts',
          verified: false,
          medicine: off,
        });
      }
    }

    // 3. IA con busqueda web — para barcode no encontrado o para lenguaje natural
    const prompt = barcode
      ? `Eres un experto en farmacia internacional. Identifica el producto farmaceutico o de parafarmacia con codigo de barras EAN "${barcode}".
Busca en internet el codigo exacto en: bases de datos de codigos de barras, registros sanitarios (AEMPS CIMA, FDA, EMA), vademecum farmaceutico, sitios de laboratorios.
Si lo identificas con confianza razonable, devuelve los datos estructurados.
NO inventes datos. Usa null o cadena vacia para los campos que no puedas verificar.
Si no logras identificarlo, pon "found": false.`
      : `Eres un experto en farmacia. Interpreta esta descripcion de medicamento y extrae los datos estructurados: "${textQuery}".
Identifica: nombre comercial, principio activo, concentracion, forma farmaceutica, laboratorio, pais de fabricacion, categoria, si requiere receta.
NO inventas datos. Usa null o cadena vacia para lo que no aparezca en la descripcion.
Si la descripcion no tiene sentido como medicamento, pon "found": false.`;

    const aiResponse = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt,
      add_context_from_internet: !!barcode, // busca en internet solo para barcode
      model: 'gemini_3_flash',
      response_json_schema: {
        type: 'object',
        properties: {
          found: { type: 'boolean' },
          confidence: { type: 'number' },
          name: { type: 'string' },
          generic_name: { type: 'string' },
          active_ingredient: { type: 'string' },
          concentration: { type: 'string' },
          forma_farmaceutica: { type: 'string', enum: ['comprimidos', 'capsulas', 'jarabe', 'crema', 'inyectable', 'otros'] },
          manufacturer: { type: 'string' },
          pais_fabricacion: { type: 'string' },
          registro_sanitario: { type: 'string' },
          codigo_nacional: { type: 'string' },
          description: { type: 'string' },
          requires_prescription: { type: 'boolean' },
          category: { type: 'string', enum: ['analgesico', 'antibiotico', 'antihistaminico', 'cardiovascular', 'digestivo', 'respiratorio', 'dermatologico', 'antiparasitario', 'antimalarico', 'vacuna', 'otros'] },
        },
        required: ['found'],
      },
    });

    const data = aiResponse || {};
    if (!data.found || !data.name) {
      return Response.json({
        found: false,
        confidence: 0,
        source: null,
        verified: false,
        medicine: null,
      });
    }

    // IA — confianza auto-reportada, capped at 0.7 (no es autoridad farmacologica)
    const aiConfidence = Math.min(Number(data.confidence) || 0.6, 0.7);
    const medicine = normalizeMedicine(data, barcode);

    return Response.json({
      found: true,
      confidence: aiConfidence,
      source: 'ai',
      verified: false,
      medicine,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});