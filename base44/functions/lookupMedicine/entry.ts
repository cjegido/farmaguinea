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

// Incrementa el contador de hits de una fuente (no confirmed, solo que devolvio resultado)
async function incrementSourceHit(base44, source) {
  try {
    const existing = await base44.entities.SourceHit.filter({ source });
    if (existing && existing.length > 0) {
      const hit = existing[0];
      await base44.entities.SourceHit.update(hit.id, {
        hits: (hit.hits || 0) + 1,
        last_hit_date: new Date().toISOString(),
      });
    } else {
      await base44.entities.SourceHit.create({
        source,
        hits: 1,
        confirmed_hits: 0,
        last_hit_date: new Date().toISOString(),
      });
    }
  } catch {}
}

// Obtiene el orden dinamico de fuentes externas segun tasa de acierto
async function getOrderedExternalSources(base44) {
  const allHits = await base44.entities.SourceHit.filter({});
  const sourceMap = {};
  for (const h of allHits) {
    sourceMap[h.source] = h;
  }
  const defaultOrder = ['rxnorm', 'openfda', 'upcitemdb', 'openfoodfacts'];
  // Filtrar bloqueadas y ordenar por confirmed_hits descendente (tasa de acierto)
  return defaultOrder
    .filter(s => !sourceMap[s]?.blocked)
    .sort((a, b) => {
      const statA = sourceMap[a];
      const statB = sourceMap[b];
      const confirmedA = statA?.confirmed_hits || 0;
      const confirmedB = statB?.confirmed_hits || 0;
      return confirmedB - confirmedA;
    });
}

// El principio activo es la sustancia activa (DCI), no la composicion del envase.
// Si llega la lista de ingredientes (pasa con complementos), se pasa a la descripcion.
function looksLikeComposition(text) {
  if (!text) return false;
  const parts = text.split(/[,;]|\s+y\s+/i).map(p => p.trim()).filter(Boolean);
  return text.length > 80 || parts.length > 3;
}

// Normaliza cualquier fuente al schema de Medicine. null = desconocido (no inventar).
function normalizeMedicine(raw, barcode) {
  const val = (v) => (v === undefined || v === null || v === '') ? null : String(v).trim();
  let activeIngredient = val(raw.active_ingredient);
  let description = val(raw.description);
  if (looksLikeComposition(activeIngredient)) {
    description = [description, `Composición: ${activeIngredient}`].filter(Boolean).join('\n');
    activeIngredient = null;
  }
  return {
    name: val(raw.name),
    generic_name: val(raw.generic_name),
    active_ingredient: activeIngredient,
    concentration: val(raw.concentration),
    forma_farmaceutica: val(raw.forma_farmaceutica) || 'otros',
    manufacturer: val(raw.manufacturer),
    pais_fabricacion: val(raw.pais_fabricacion),
    registro_sanitario: val(raw.registro_sanitario),
    codigo_nacional: val(raw.codigo_nacional),
    description,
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

// --- Fuente: RxNorm (NIH RxNav) ---
// CLASIFICACION: base de datos farmacologica autoritativa (EE.UU.).
// Busca por UPC/barcode o por nombre. Sin API key. Confianza: 0.8.
async function lookupRxNorm(barcode, textQuery) {
  try {
    let rxcui = null;
    if (barcode) {
      const resp = await fetch(`https://rxnav.nlm.nih.gov/REST/rxcui.json?idtype=UPC&id=${barcode}`, {
        headers: { Accept: 'application/json' },
      });
      if (!resp.ok) return null;
      const json = await resp.json();
      rxcui = json?.idGroup?.rxnormId?.[0];
    } else if (textQuery) {
      // getDrugs hace matching aproximado (mejor que findRxcuiByString que requiere exacto)
      const resp = await fetch(`https://rxnav.nlm.nih.gov/REST/drugs.json?name=${encodeURIComponent(textQuery)}`, {
        headers: { Accept: 'application/json' },
      });
      if (!resp.ok) return null;
      const json = await resp.json();
      const concepts = json?.drugGroup?.conceptGroup?.flatMap((g) => g.conceptProperties || []) || [];
      // Preferir tipos SBD (branded) o SCD (clinical drug) sobre IN (ingredient)
      const preferred = concepts.find((c) => c.tty === 'SBD' || c.tty === 'SCD') || concepts[0];
      rxcui = preferred?.rxcui;
    }
    if (!rxcui) return null;

    // Concept properties: name, tty, synonym
    const propsResp = await fetch(`https://rxnav.nlm.nih.gov/REST/rxcui/${rxcui}/properties.json`, {
      headers: { Accept: 'application/json' },
    });
    if (!propsResp.ok) return null;
    const propsJson = await propsResp.json();
    const concept = propsJson?.conceptGroup?.[0]?.conceptProperties || propsJson?.conceptProperties;
    if (!concept || !concept.name) return null;

    // All properties: ACTIVE_INGREDIENT, RXNORM_AVAILABLE_STRENGTH
    let activeIngredient = null;
    let strength = null;
    try {
      const allPropsResp = await fetch(`https://rxnav.nlm.nih.gov/REST/rxcui/${rxcui}/allProperties.json`, {
        headers: { Accept: 'application/json' },
      });
      if (allPropsResp.ok) {
        const allPropsJson = await allPropsResp.json();
        const props = allPropsJson?.propConceptGroup?.propConcept || [];
        for (const p of props) {
          if (p.propName === 'ACTIVE_INGREDIENT') activeIngredient = p.propValue;
          if (p.propName === 'RXNORM_AVAILABLE_STRENGTH') strength = p.propValue;
        }
      }
    } catch {}

    const name = concept.name || '';
    const nameLower = name.toLowerCase();
    let form = 'otros';
    if (nameLower.includes('tablet') || nameLower.includes('comprim')) form = 'comprimidos';
    else if (nameLower.includes('capsul')) form = 'capsulas';
    else if (nameLower.includes('syrup') || nameLower.includes('solution') || nameLower.includes('jarabe')) form = 'jarabe';
    else if (nameLower.includes('cream') || nameLower.includes('ointment') || nameLower.includes('crema')) form = 'crema';
    else if (nameLower.includes('inject')) form = 'inyectable';

    return normalizeMedicine({
      name,
      generic_name: concept.synonym || name,
      active_ingredient: activeIngredient,
      concentration: strength,
      forma_farmaceutica: form,
      description: name,
    }, barcode);
  } catch {
    return null;
  }
}

// --- Fuente: openFDA (FDA NDC Directory) ---
// CLASIFICACION: base de datos farmacologica autoritativa (EE.UU.).
// Busca por NDC/barcode o por brand_name. API key opcional. Confianza: 0.8.
async function lookupOpenFDA(barcode, textQuery) {
  try {
    let url;
    if (barcode) {
      url = `https://api.fda.gov/drug/ndc.json?search=product_ndc:"${barcode}"&limit=1`;
    } else if (textQuery) {
      url = `https://api.fda.gov/drug/ndc.json?search=brand_name:"${encodeURIComponent(textQuery)}"&limit=1`;
    } else {
      return null;
    }
    const resp = await fetch(url, { headers: { 'User-Agent': 'FarmaGuinea/1.0' } });
    if (!resp.ok) return null;
    const json = await resp.json();
    if (!json.results || json.results.length === 0) return null;
    const r = json.results[0];
    const active = r.active_ingredients?.[0];
    // Mapear forma farmaceutica de openFDA (ingles) al enum espanol
    const rawForm = (r.form || '').toUpperCase();
    let form = 'otros';
    if (rawForm.includes('TABLET')) form = 'comprimidos';
    else if (rawForm.includes('CAPSULE')) form = 'capsulas';
    else if (rawForm.includes('SOLUTION') || rawForm.includes('SYRUP') || rawForm.includes('SUSPENSION')) form = 'jarabe';
    else if (rawForm.includes('CREAM') || rawForm.includes('OINTMENT') || rawForm.includes('GEL')) form = 'crema';
    else if (rawForm.includes('INJECT')) form = 'inyectable';
    // Detectar si requiere receta
    const requiresRx = (r.product_type || '').toUpperCase().includes('PRESCRIPTION');
    return normalizeMedicine({
      name: r.brand_name || r.generic_name || '',
      generic_name: r.generic_name || '',
      active_ingredient: active?.name || '',
      concentration: active?.strength || '',
      forma_farmaceutica: form,
      manufacturer: r.manufacturer_name || '',
      description: r.purpose || r.indications_and_usage || '',
      requires_prescription: requiresRx,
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

    // 0. Sinónimos aprendidos — confianza 1.0, instantáneo (solo para texto)
    if (textQuery) {
      const normalizedTerm = normalizeText(textQuery);
      const synonyms = await base44.entities.MedicineSynonym.filter({ term_normalized: normalizedTerm });
      if (synonyms && synonyms.length > 0) {
        const syn = synonyms[0];
        const medicine = await base44.entities.Medicine.get(syn.medicine_id);
        if (medicine) {
          return Response.json({
            found: true,
            confidence: 1.0,
            source: 'synonym',
            verified: true,
            existing_id: medicine.id,
            medicine,
          });
        }
      }
    }

    // 1. Catálogo local por barcode — confianza alta, verificado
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

    // 2. Fuentes externas en orden dinámico (según tasa de acierto)
    const sourceConfidence = {
      rxnorm: 0.8,
      openfda: 0.8,
      upcitemdb: 0.75,
      openfoodfacts: 0.5,
    };
    const orderedSources = await getOrderedExternalSources(base44);
    for (const srcName of orderedSources) {
      let result = null;
      if (srcName === 'rxnorm') result = await lookupRxNorm(barcode, textQuery);
      else if (srcName === 'openfda') result = await lookupOpenFDA(barcode, textQuery);
      else if (srcName === 'upcitemdb' && barcode) result = await lookupUPCitemdb(barcode);
      else if (srcName === 'openfoodfacts' && barcode) result = await lookupOpenFoodFacts(barcode);

      if (result && result.name) {
        // Registrar hit (la fuente devolvió un resultado)
        await incrementSourceHit(base44, srcName);
        return Response.json({
          found: true,
          confidence: sourceConfidence[srcName] || 0.5,
          source: srcName,
          verified: false,
          medicine: result,
        });
      }
    }

    // 3. IA con busqueda web — para barcode no encontrado o para lenguaje natural
    const prompt = barcode
      ? `Eres un experto en farmacia internacional. Identifica el producto farmaceutico o de parafarmacia con codigo de barras EAN "${barcode}".
Busca el codigo exacto en estas bases de conocimiento autoritativas:
- EMA (European Medicines Agency, https://www.ema.europa.eu/en/medicines): medicamentos autorizados en la Union Europea
- NHSBSA dm+d browser (https://dmd-browser.nhsbsa.nhs.uk): diccionario de medicamentos UK con GTIN y codigos SNOMED
- WHO INN (https://www.who.int/teams/health-product-and-policy-standards/inn): nombres genericos internacionales de principios activos
- AEMPS CIMA: registros sanitarios espanoles
- FDA openFDA: registros de medicamentos de EE.UU.
- GS1 (https://www.gs1.org/industries/healthcare): estandar de codigos DataMatrix para productos sanitarios
Si lo identificas con confianza razonable, devuelve los datos estructurados.
Principio activo: SOLO la sustancia o sustancias activas por su nombre generico (DCI), como maximo 3, sin excipientes ni la lista de ingredientes del envase. Si es un complemento o producto sin principio activo claro, deja el campo vacio.
NO inventes datos. Usa null o cadena vacia para los campos que no puedas verificar.
Si no logras identificarlo, pon "found": false.`
      : `Eres un experto en farmacia. Interpreta esta descripcion de medicamento y extrae los datos estructurados: "${textQuery}".
Consulta estas bases de conocimiento para verificar la informacion:
- EMA (European Medicines Agency): medicamentos autorizados en la UE
- NHSBSA dm+d: diccionario de medicamentos UK con GTIN/SNOMED
- WHO INN: nombres genericos internacionales de principios activos
- AEMPS CIMA y FDA openFDA para registros sanitarios
Identifica: nombre comercial, principio activo, concentracion, forma farmaceutica, laboratorio, pais de fabricacion, categoria, si requiere receta.
Principio activo: SOLO la sustancia o sustancias activas por su nombre generico (DCI), como maximo 3, sin excipientes ni la lista de ingredientes del envase. Si es un complemento o producto sin principio activo claro, deja el campo vacio.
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