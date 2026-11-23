// Catalogo maestro de medicamentos: adaptadores y utilidades compartidas.
// El modelo nuevo (CatalogoMaestro + StockFarmacia) se traduce a la forma que ya
// usan las pantallas publicas (Medicine + StockItem) para no duplicar logica.
import { base44 } from '@/api/base44Client';
import { store } from '@/lib/dataStore';
import { esFarmaciaPublica } from '@/lib/pharmacyEstado';
import { leerCachePublica, guardarCachePublica } from '@/lib/catalogCache';
import { tablaSintomas } from '@/lib/sintomas';
import { dosisDe } from '@/lib/dosis';

export const CATEGORIAS = [
  { value: 'antipaludico', label: 'Antipalúdicos' },
  { value: 'antibiotico', label: 'Antibióticos' },
  { value: 'analgesico_fiebre', label: 'Analgésicos / Fiebre' },
  { value: 'pediatria', label: 'Pediatría' },
  { value: 'diabetes', label: 'Diabetes' },
  { value: 'hipertension', label: 'Hipertensión' },
  { value: 'salud_sexual_reproductiva', label: 'Salud sexual y reproductiva' },
  { value: 'rehidratacion', label: 'Rehidratación' },
  { value: 'vitaminas', label: 'Vitaminas' },
  { value: 'otros', label: 'Otros' },
];

export const FORMAS = [
  { value: 'comprimido', label: 'Comprimido' },
  { value: 'capsula', label: 'Cápsula' },
  { value: 'jarabe', label: 'Jarabe' },
  { value: 'inyectable', label: 'Inyectable' },
  { value: 'crema', label: 'Crema' },
  { value: 'sobre', label: 'Sobre' },
  { value: 'gotas', label: 'Gotas' },
  { value: 'pomada', label: 'Pomada' },
  { value: 'supositorio', label: 'Supositorio' },
  { value: 'otro', label: 'Otro' },
];

export const DISPONIBILIDAD = [
  { value: 'si', label: 'Sí', quantity: 10, tone: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
  { value: 'pocas', label: 'Pocas unidades', quantity: 2, tone: 'bg-amber-50 text-amber-800 ring-amber-200' },
  { value: 'no', label: 'No', quantity: 0, tone: 'bg-red-50 text-red-700 ring-red-200' },
];

export const ORIGENES = ['panel', 'importacion', 'whatsapp', 'admin'];

const CANTIDAD = { si: 10, pocas: 2, no: 0 };

export function etiqueta(lista, valor) {
  return lista.find((o) => o.value === valor)?.label || valor || '';
}

// Minusculas, sin tildes, sin espacios de mas y unificando mg, / y +
export function normalizar(v) {
  return (v || '')
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s*\/\s*/g, '/')
    .replace(/\s*\+\s*/g, '+')
    .replace(/(\d)\s*mg\b/g, '$1mg')
    .replace(/[.,;:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Clave para detectar duplicados: principios activos (sin orden, sin tildes ni
// signos) + dosis normalizada por componente + forma.
export function claveDuplicado(med) {
  const principios = (Array.isArray(med?.principio_activo) ? med.principio_activo : [med?.principio_activo])
    .filter(Boolean)
    .map((p) => normalizar(p).replace(/\s+/g, ' ').trim())
    .sort()
    .join('+');
  const dosis = dosisDe(med).join('+');
  const forma = normalizar(med?.forma).replace(/s$/, '');
  return `${principios}|${dosis}|${forma}`;
}

export function catalogoToMedicine(c) {
  const principios = (Array.isArray(c?.principio_activo) ? c.principio_activo : [c?.principio_activo]).filter(Boolean);
  return {
    id: c.id,
    name: c.nombre_comercial,
    generic_name: principios.join(', '),
    active_ingredient: principios.join(', '),
    principios,
    concentration: c.concentracion,
    forma_farmaceutica: c.forma,
    category: c.categoria,
    requires_prescription: !!c.requiere_receta,
    excluir_de_busqueda_por_sintoma: !!c.excluir_de_busqueda_por_sintoma,
    manufacturer: c.laboratorio,
    description: c.presentacion || '',
    sinonimos: Array.isArray(c.sinonimos) ? c.sinonimos : [],
    nota_ficha: c.nota_ficha || '',
    es_sensible: !!c.es_sensible,
    es_prueba: !!c.es_prueba,
    origen_catalogo: true,
  };
}

export function stockFarmaciaToStockItem(s) {
  return {
    id: s.id,
    pharmacy_id: s.farmacia_id,
    medicine_id: s.medicamento_id,
    price: Number(s.precio_xaf || 0),
    quantity: CANTIDAD[s.disponible] ?? 0,
    disponible: s.disponible,
    last_updated_by_pharmacy: s.fecha_actualizacion || s.updated_date,
    origen_catalogo: true,
  };
}

export function esPublico(registro) {
  return !!registro && registro.es_prueba !== true;
}

// Datos publicos: catalogo maestro + modelo antiguo, sin datos de prueba.
// Lo ultimo guardado en el dispositivo: la portada pinta al instante y la red
// solo confirma o actualiza despues.
export function datosCachePublica() {
  const cache = leerCachePublica();
  const datos = cache?.datos;
  if (!datos) return null;
  const medicines = datos.medicines || [];
  const pharmacies = datos.pharmacies || [];
  if (medicines.length === 0 && pharmacies.length === 0) return null;
  return {
    medicines,
    stockItems: datos.stockItems || [],
    pharmacies,
    sintomas: datos.sintomas || null,
    cacheTs: cache.ts,
  };
}

export async function loadPublicData() {
  const cache = leerCachePublica();

  // Sin conexion: catalogo y farmacias guardados en el dispositivo
  if (typeof navigator !== 'undefined' && !navigator.onLine && cache) {
    return { ...cache.datos, cacheTs: cache.ts };
  }

  const [catalogo, stockNuevo, farmacias, medicamentosAntiguos, stockAntiguo, sintomas] = await Promise.all([
    base44.entities.CatalogoMaestro.list().catch(() => []),
    base44.entities.StockFarmacia.list().catch(() => []),
    store.Pharmacy.list().catch(() => []),
    store.Medicine.list().catch(() => []),
    store.StockItem.list().catch(() => []),
    base44.entities.Sintoma.list().catch(() => []),
  ]);

  // Solo farmacias verificadas: las pendientes pueden cargar stock pero no se publican
  const pharmacies = (farmacias || []).filter(esFarmaciaPublica);
  const idsFarmacias = new Set(pharmacies.map((p) => p.id));

  const medicines = [
    ...(catalogo || []).filter((c) => esPublico(c) && c.activo !== false).map(catalogoToMedicine),
    ...(medicamentosAntiguos || []).filter(esPublico),
  ];
  const idsMedicamentos = new Set(medicines.map((m) => m.id));

  const stockItems = [
    ...(stockNuevo || []).map(stockFarmaciaToStockItem),
    ...(stockAntiguo || []).filter(esPublico),
  ].filter((s) => idsFarmacias.has(s.pharmacy_id) && idsMedicamentos.has(s.medicine_id));

  // Si la red fallo del todo, seguimos con lo guardado
  if (medicines.length === 0 && pharmacies.length === 0 && cache) {
    return { ...cache.datos, cacheTs: cache.ts };
  }

  const tabla = tablaSintomas(sintomas);
  guardarCachePublica({ medicines, stockItems, pharmacies, sintomas: tabla });
  return { medicines, stockItems, pharmacies, sintomas: tabla, cacheTs: Date.now() };
}

export async function getPublicMedicine(id) {
  const catalogo = await base44.entities.CatalogoMaestro.get(id).catch(() => null);
  if (catalogo && esPublico(catalogo) && catalogo.activo !== false) return catalogoToMedicine(catalogo);
  const antiguo = await store.Medicine.get(id).catch(() => null);
  if (antiguo && esPublico(antiguo)) return antiguo;
  return null;
}

export async function getPublicPharmacy(id) {
  const farmacia = await store.Pharmacy.get(id).catch(() => null);
  return esFarmaciaPublica(farmacia) ? farmacia : null;
}

// Stock de una farmacia en el modelo nuevo + el antiguo (aun sin migrar).
export async function loadPharmacyStock(pharmacyId) {
  const [nuevo, antiguo] = await Promise.all([
    base44.entities.StockFarmacia.filter({ farmacia_id: pharmacyId }).catch(() => []),
    store.StockItem.filter({ pharmacy_id: pharmacyId }).catch(() => []),
  ]);
  return [
    ...(nuevo || []).map(stockFarmaciaToStockItem),
    ...(antiguo || []).filter(esPublico),
  ];
}

// Stock (modelo nuevo + antiguo) de un medicamento concreto, para su ficha publica.
export async function loadStockForMedicine(medicineId) {
  const [nuevo, antiguo] = await Promise.all([
    base44.entities.StockFarmacia.filter({ medicamento_id: medicineId }).catch(() => []),
    store.StockItem.filter({ medicine_id: medicineId }).catch(() => []),
  ]);
  return [
    ...(nuevo || []).map(stockFarmaciaToStockItem),
    ...(antiguo || []).filter(esPublico),
  ];
}

// Medicamentos por id para los paneles internos (sin filtrar datos de prueba).
export async function loadMedicinesByIds(ids) {
  const map = {};
  await Promise.all((ids || []).map(async (id) => {
    const catalogo = await base44.entities.CatalogoMaestro.get(id).catch(() => null);
    if (catalogo) { map[id] = catalogoToMedicine(catalogo); return; }
    const antiguo = await store.Medicine.get(id).catch(() => null);
    if (antiguo) map[id] = antiguo;
  }));
  return map;
}

export async function loadCatalogoActivo() {
  const rows = await base44.entities.CatalogoMaestro.list().catch(() => []);
  return (rows || []).filter((c) => c.activo !== false && c.es_prueba !== true);
}