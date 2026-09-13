import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';

// Busca el codigo de barras en Open Food Facts (API publica gratuita, sin key)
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
    return {
      found: true,
      name: p.product_name || p.generic_name || '',
      generic_name: p.generic_name || '',
      active_ingredient: p.ingredients_text || '',
      concentration: p.quantity || '',
      forma_farmaceutica: 'otros',
      manufacturer: p.brands || '',
      pais_fabricacion: p.countries || '',
      registro_sanitario: '',
      codigo_nacional: '',
      description: p.categories || '',
      requires_prescription: false,
      category: 'otros',
    };
  } catch {
    return null;
  }
}

// Busca el codigo de barras en UPCitemdb (API publica, sin key)
async function lookupUPCitemdb(barcode) {
  try {
    const resp = await fetch(`https://api.upcitemdb.com/prod/trial/lookup?upc=${barcode}`);
    if (!resp.ok) return null;
    const json = await resp.json();
    if (json.code !== 'OK' || !json.items || json.items.length === 0) return null;
    const item = json.items[0];
    if (!item.title) return null;
    return {
      found: true,
      name: item.title || '',
      generic_name: '',
      active_ingredient: '',
      concentration: item.size || '',
      forma_farmaceutica: 'otros',
      manufacturer: item.brand || '',
      pais_fabricacion: '',
      registro_sanitario: '',
      codigo_nacional: '',
      description: item.description || item.category || '',
      requires_prescription: false,
      category: 'otros',
    };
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
    const { barcode, name } = body || {};
    if (!barcode && !name) {
      return Response.json({ error: 'Se requiere barcode o name' }, { status: 400 });
    }

    // 1. Verificar primero en la BD servidor
    if (barcode) {
      const existing = await base44.entities.Medicine.filter({ barcode });
      if (existing && existing.length > 0) {
        return Response.json({ found: true, medicine: existing[0] });
      }
    }
    if (name && !barcode) {
      const existing = await base44.entities.Medicine.filter({ name });
      if (existing && existing.length > 0) {
        return Response.json({ found: true, medicine: existing[0] });
      }
    }

    // 2. Intentar APIs de codigos de barras (rapido, directo, sin coste de creditos)
    if (barcode) {
      const off = await lookupOpenFoodFacts(barcode);
      if (off && off.found && off.name) {
        const medData = { ...off, barcode };
        const created = await base44.entities.Medicine.create(medData);
        return Response.json({ found: true, medicine: created });
      }
      const upc = await lookupUPCitemdb(barcode);
      if (upc && upc.found && upc.name) {
        const medData = { ...upc, barcode };
        const created = await base44.entities.Medicine.create(medData);
        return Response.json({ found: true, medicine: created });
      }
    }

    // 3. Buscar en internet con IA (prompt mejorado)
    const searchQuery = barcode
      ? `producto farmaceutico codigo de barras EAN "${barcode}"`
      : `medicamento llamado "${name}"`;

    const prompt = `Eres un experto en farmacia internacional. Identifica el producto correspondiente a: ${searchQuery}.

Busca en internet el codigo de barras exacto "${barcode || name}" en:
- Bases de datos de codigos de barras (barcodelookup.com, ean-search.org, upcitemdb.com)
- Registros sanitarios (AEMPS CIMA para Espana, FDA para EE.UU., EMA para Europa)
- Vademecum farmaceutico
- Sitios de laboratorios (Cipla, Sun Pharma, Bayer, etc.)

IMPORTANTE: Busca el numero "${barcode || name}" literalmente. Si aparece en algun resultado, identifica el producto.

Devuelve los datos estructurados. Si no logras identificarlo con confianza razonable, pon "found": false.`;

    const aiResponse = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt,
      add_context_from_internet: true,
      model: 'gemini_3_flash',
      response_json_schema: {
        type: 'object',
        properties: {
          found: { type: 'boolean' },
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
      return Response.json({ found: false });
    }

    // 4. Guardar en el catalogo permanente (aprendizaje)
    const medData = {
      barcode: barcode || '',
      name: data.name,
      generic_name: data.generic_name || '',
      active_ingredient: data.active_ingredient || '',
      concentration: data.concentration || '',
      forma_farmaceutica: data.forma_farmaceutica || 'otros',
      manufacturer: data.manufacturer || '',
      pais_fabricacion: data.pais_fabricacion || '',
      registro_sanitario: data.registro_sanitario || '',
      codigo_nacional: data.codigo_nacional || '',
      description: data.description || '',
      requires_prescription: !!data.requires_prescription,
      category: data.category || 'otros',
    };

    const created = await base44.entities.Medicine.create(medData);
    return Response.json({ found: true, medicine: created });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});