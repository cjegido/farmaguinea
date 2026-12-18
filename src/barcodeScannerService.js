'use strict';

const { randomUUID } = require('crypto');
const { normalize } = require('./search');

class BarcodeError extends Error {
  constructor(code, message, cause) {
    super(message, cause ? { cause } : undefined);
    this.name = 'BarcodeError';
    this.code = code;
  }
}

function validGtin(value) {
  if (!/^(?:\d{13}|\d{14})$/.test(value)) return false;
  let sum = 0;
  for (let i = value.length - 2, position = 0; i >= 0; i--, position++) {
    sum += Number(value[i]) * (position % 2 === 0 ? 3 : 1);
  }
  return (10 - sum % 10) % 10 === Number(value[value.length - 1]);
}

function expiryFromGs1(value, referenceYear = new Date().getUTCFullYear()) {
  if (!/^\d{6}$/.test(value)) throw new BarcodeError('INVALID_GS1', 'La caducidad GS1 no es válida.');
  const yy = Number(value.slice(0, 2));
  const start = referenceYear - 49;
  const year = start + ((yy - start % 100 + 100) % 100);
  const month = Number(value.slice(2, 4));
  let day = Number(value.slice(4, 6));
  if (month < 1 || month > 12) throw new BarcodeError('INVALID_GS1', 'La caducidad GS1 no es válida.');
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  if (day === 0) day = lastDay;
  if (day > lastDay) throw new BarcodeError('INVALID_GS1', 'La caducidad GS1 no es válida.');
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function parseScannedCode(rawScannedCode) {
  if (typeof rawScannedCode !== 'string' || rawScannedCode.length > 200) {
    throw new BarcodeError('INVALID_BARCODE', 'Introduce un código válido.');
  }
  const code = rawScannedCode.trim().replace(/^\]d2/i, '');
  let gtin = code;
  let expiryDate = null;
  let batchNumber = null;
  if (/^01\d{14}/.test(code) && code.length >= 16) {
    gtin = code.slice(2, 16);
    let remaining = code.slice(16);
    const seen = new Set();
    while (remaining) {
      if (remaining[0] === '\x1d') { remaining = remaining.slice(1); continue; }
      const ai = remaining.slice(0, 2);
      if (seen.has(ai)) throw new BarcodeError('INVALID_GS1', `Identificador GS1 repetido: ${ai}.`);
      seen.add(ai);
      if (['11', '13', '15', '16', '17'].includes(ai)) {
        const value = remaining.slice(2, 8);
        if (!/^\d{6}$/.test(value)) throw new BarcodeError('INVALID_GS1', 'Fecha GS1 incompleta.');
        if (ai === '17') expiryDate = expiryFromGs1(value);
        remaining = remaining.slice(8);
      } else if (ai === '10' || ai === '21') {
        const separator = remaining.indexOf('\x1d', 2);
        const value = remaining.slice(2, separator < 0 ? undefined : separator);
        if (!/^[\x21-\x7e]{1,20}$/.test(value)) throw new BarcodeError('INVALID_GS1', 'Lote o número de serie GS1 no válido.');
        if (ai === '10') batchNumber = value;
        remaining = separator < 0 ? '' : remaining.slice(separator + 1);
      } else {
        throw new BarcodeError('UNSUPPORTED_GS1', `Identificador GS1 no compatible: ${ai}.`);
      }
    }
  }
  if (!validGtin(gtin)) throw new BarcodeError('INVALID_BARCODE', 'El código o su dígito de control no son válidos.');
  return { ean13: gtin.length === 14 && gtin.startsWith('0') ? gtin.slice(1) : gtin, expiryDate, batchNumber };
}

async function getJson(url, source) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const response = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } });
    if (response.status === 404) return null;
    if (!response.ok) throw new BarcodeError('SOURCE_UNAVAILABLE', `${source} respondió con HTTP ${response.status}.`);
    return await response.json();
  } catch (error) {
    if (error instanceof BarcodeError) throw error;
    throw new BarcodeError('SOURCE_UNAVAILABLE', `No se pudo consultar ${source}; inténtalo de nuevo.`, error);
  } finally {
    clearTimeout(timer);
  }
}

function officialUrl(value) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol === 'https:') return url.href;
  } catch {
    throw new BarcodeError('INVALID_MEDICINE', 'La URL del medicamento no es válida.');
  }
  throw new BarcodeError('INVALID_MEDICINE', 'La URL del medicamento debe usar HTTPS.');
}

function baseMedicine(ean13, source, data) {
  if (typeof data.commercial_name !== 'string' || !data.commercial_name.trim() || data.commercial_name.length > 255 ||
      !Array.isArray(data.active_ingredients) || !data.active_ingredients.length ||
      data.active_ingredients.some((item) => !item || typeof item.name !== 'string' || !item.name.trim() ||
        item.name.length > 255 || (item.dosage != null && (typeof item.dosage !== 'string' || item.dosage.length > 255))) ||
      (data.manufacturer != null && (typeof data.manufacturer !== 'string' || data.manufacturer.length > 255)) ||
      (data.dosage_form != null && (typeof data.dosage_form !== 'string' || data.dosage_form.length > 100)) ||
      (data.requires_prescription != null && typeof data.requires_prescription !== 'boolean')) {
    throw new BarcodeError('INVALID_SOURCE_DATA', `Los datos de ${source} están incompletos; no se guardaron.`);
  }
  return {
    id: randomUUID(), ean13, country_origin: null, source,
    commercial_name: data.commercial_name,
    active_ingredients: data.active_ingredients,
    normalized_search_text: normalize([data.commercial_name, ...data.active_ingredients.map((item) => item.name)].join(' ')),
    manufacturer: data.manufacturer || null,
    dosage_form: data.dosage_form || null,
    requires_prescription: typeof data.requires_prescription === 'boolean' ? data.requires_prescription : null,
    image_url: officialUrl(data.image_url),
    leaflet_url: officialUrl(data.leaflet_url),
    is_verified: data.is_verified === true,
  };
}

async function lookupCima(ean13) {
  const cn = ean13.slice(6, 12);
  const data = await getJson(`https://cima.aemps.es/cima/rest/medicamento?cn=${cn}`, 'CIMA');
  if (!data) return null;
  if (!Array.isArray(data.presentaciones) || !data.presentaciones.some((item) => String(item.cn) === cn)) {
    throw new BarcodeError('INVALID_SOURCE_DATA', 'CIMA no devolvió la presentación solicitada.');
  }
  return baseMedicine(ean13, 'CIMA_ES', {
    commercial_name: data.nombre,
    active_ingredients: (data.principiosActivos || []).map((item) => ({
      name: item.nombre, dosage: [item.cantidad, item.unidad].filter(Boolean).join(' ') || null,
    })).filter((item) => item.name),
    manufacturer: data.labtitular,
    dosage_form: data.formaFarmaceutica && data.formaFarmaceutica.nombre,
    requires_prescription: data.receta,
    image_url: (data.fotos || []).find((item) => item.tipo === 'materialas')?.url,
    leaflet_url: (data.docs || []).find((item) => item.tipo === 2)?.urlHtml,
    is_verified: true,
  });
}

async function lookupFrance(ean13) {
  const data = await getJson(`https://medicaments-api.giygas.dev/v1/medicaments?cip=${ean13}`, 'BDPM (servicio de terceros)');
  if (!data) return null;
  if (!Array.isArray(data.presentation) || !data.presentation.some((item) => String(item.cip13) === ean13)) {
    throw new BarcodeError('INVALID_SOURCE_DATA', 'El servicio francés no devolvió la presentación solicitada.');
  }
  return baseMedicine(ean13, 'BDPM_FR', {
    commercial_name: data.elementPharmaceutique,
    active_ingredients: (data.composition || []).filter((item) => item.natureComposant === 'SA' && item.denominationSubstance)
      .map((item) => ({ name: item.denominationSubstance, dosage: item.dosage || null })),
    manufacturer: data.titulaire,
    dosage_form: data.formePharmaceutique,
    requires_prescription: null,
    leaflet_url: /^\d+$/.test(String(data.cis)) ? `https://base-donnees-publique.medicaments.gouv.fr/affichageDoc.php?specid=${data.cis}&typedoc=N` : null,
    is_verified: false,
  });
}

async function lookupFda(ean13) {
  const values = [ean13];
  if (ean13.length === 13 && ean13.startsWith('0')) values.push(ean13.slice(1));
  const terms = values.map((value) => `openfda.upc.exact:"${value}"`).join(' OR ');
  const url = `https://api.fda.gov/drug/ndc.json?search=${encodeURIComponent(terms)}&limit=2`;
  const data = await getJson(url, 'openFDA');
  if (!data) return null;
  if (!Array.isArray(data.results)) throw new BarcodeError('INVALID_SOURCE_DATA', 'openFDA devolvió datos incompletos.');
  if (data.results.length > 1 || (data.meta && data.meta.results && data.meta.results.total > 1)) {
    throw new BarcodeError('AMBIGUOUS_SOURCE', 'openFDA devolvió varias coincidencias; verifica el envase manualmente.');
  }
  const item = data.results[0];
  const upcs = item && item.openfda && item.openfda.upc;
  if (!item || !Array.isArray(upcs) || !upcs.some((upc) => values.includes(String(upc)))) {
    throw new BarcodeError('INVALID_SOURCE_DATA', 'openFDA no confirmó el código solicitado.');
  }
  return baseMedicine(ean13, 'OPENFDA', {
    commercial_name: item.brand_name,
    active_ingredients: (item.active_ingredients || []).filter((ingredient) => ingredient.name)
      .map((ingredient) => ({ name: ingredient.name, dosage: ingredient.strength || null })),
    manufacturer: item.labeler_name,
    dosage_form: item.dosage_form,
    requires_prescription: null,
    is_verified: false,
  });
}

async function findMedicine(dbClient, ean13) {
  const [rows] = await dbClient.query('SELECT * FROM global_medicines WHERE ean13 = ? LIMIT 1', [ean13]);
  if (!rows.length) return null;
  const medicine = rows[0];
  if (typeof medicine.active_ingredients === 'string') medicine.active_ingredients = JSON.parse(medicine.active_ingredients);
  medicine.is_verified = Boolean(Number(medicine.is_verified));
  if (medicine.requires_prescription != null) medicine.requires_prescription = Boolean(Number(medicine.requires_prescription));
  return medicine;
}

async function insertMedicine(dbClient, medicine) {
  await dbClient.query(
    `INSERT INTO global_medicines
      (id, ean13, country_origin, source, commercial_name, active_ingredients, normalized_search_text,
       manufacturer, dosage_form, requires_prescription, image_url, leaflet_url, is_verified)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [medicine.id, medicine.ean13, medicine.country_origin, medicine.source, medicine.commercial_name,
      JSON.stringify(medicine.active_ingredients), medicine.normalized_search_text, medicine.manufacturer,
      medicine.dosage_form, medicine.requires_prescription, medicine.image_url, medicine.leaflet_url, medicine.is_verified]
  );
}

async function scanAndResolveMedicine(rawScannedCode, dbClient) {
  const { ean13, expiryDate, batchNumber } = parseScannedCode(rawScannedCode);
  const metadata = { ean13, extractedExpiryDate: expiryDate, extractedBatchNumber: batchNumber };
  const local = await findMedicine(dbClient, ean13);
  if (local) return { status: 'FOUND', foundIn: 'LOCAL_DB', medicine: local, ...metadata };
  let medicine;
  if (/^847000\d{7}$/.test(ean13)) medicine = await lookupCima(ean13);
  else if (/^34009\d{8}$/.test(ean13)) medicine = await lookupFrance(ean13);
  if (!medicine) medicine = await lookupFda(ean13);
  if (!medicine) return { status: 'NOT_FOUND_NEEDS_CREATION', ...metadata, detectedCountry: null };
  try {
    await insertMedicine(dbClient, medicine);
  } catch (error) {
    if (error.code !== 'ER_DUP_ENTRY') throw error;
    const existing = await findMedicine(dbClient, ean13);
    if (!existing) throw error;
    return { status: 'FOUND', foundIn: 'LOCAL_DB', medicine: existing, ...metadata };
  }
  return { status: 'FOUND', foundIn: medicine.source, medicine, ...metadata };
}

async function createCrowdsourcedMedicine(medicineData, dbClient) {
  if (!medicineData || typeof medicineData.commercial_name !== 'string' || !medicineData.commercial_name.trim() ||
      medicineData.commercial_name.trim().length > 255 || !Array.isArray(medicineData.active_ingredients) ||
      !medicineData.active_ingredients.length || medicineData.active_ingredients.some((item) =>
        !item || typeof item.name !== 'string' || !item.name.trim() || (item.dosage != null && typeof item.dosage !== 'string'))) {
    throw new BarcodeError('INVALID_MEDICINE', 'Indica el nombre y al menos un principio activo válido.');
  }
  const { ean13 } = parseScannedCode(medicineData.ean13);
  const medicine = baseMedicine(ean13, 'PHARMACY_CROWDSOURCED', {
    commercial_name: medicineData.commercial_name.trim(),
    active_ingredients: medicineData.active_ingredients.map((item) => ({ name: item.name.trim(), dosage: item.dosage ? item.dosage.trim() : null })),
    manufacturer: medicineData.manufacturer,
    dosage_form: medicineData.dosage_form,
    requires_prescription: medicineData.requires_prescription,
    image_url: medicineData.image_url,
    is_verified: false,
  });
  try {
    await insertMedicine(dbClient, medicine);
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') throw new BarcodeError('MEDICINE_EXISTS', 'Ese código ya existe en el catálogo.', error);
    throw error;
  }
  return medicine;
}

module.exports = { BarcodeError, parseScannedCode, scanAndResolveMedicine, createCrowdsourcedMedicine };
