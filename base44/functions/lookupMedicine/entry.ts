import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';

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

    // 1. Verificar primero en la BD servidor (evita duplicados si el caché local estaba desactualizado)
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

    // 2. Buscar en internet con IA
    const searchQuery = barcode
      ? `medicamento con codigo de barras EAN/GTIN "${barcode}"`
      : `medicamento llamado "${name}"`;

    const prompt = `Eres un experto en farmacia internacional. Identifica el medicamento correspondiente a: ${searchQuery}.
Busca en internet en registros sanitarios oficiales (AEMPS CIMA para Espana, CDSCO para India, EMA para Europa, FDA para EE.UU.), vademecum, y sitios web de laboratorios farmaceuticos.

Consejos:
- Si el codigo de barras empieza por 847, es un medicamento espanol: los 6 digitos despues del prefijo 847000 forman el "codigo nacional" de la AEMPS. Buscalo en el registro AEMPS CIMA.
- Para productos indios, busca en 1mg, Netmeds, o el sitio del fabricante (Cipla, Sun Pharma, etc.).
- Para productos europeos, busca en el registro sanitario del pais correspondiente.

Devuelve los datos estructurados del medicamento. Si no logras identificarlo con confianza, pon "found": false y deja los demas campos vacios.`;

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

    // 3. Guardar en el catalogo permanente (aprendizaje)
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