// Servicios de farmacia (tests rápidos, tensión, inyecciones…): catálogo,
// búsqueda por nombre o sinónimos y utilidades compartidas.
import { ICONO } from '@/components/icons/Icono';
import { base44 } from '@/api/base44Client';
import { normalizar } from '@/lib/catalogo';
import { mejorCoincidencia } from '@/lib/coincidencia';

const ICONOS = {
  bug: ICONO.testtube,
  baby: ICONO.baby,
  'heart-pulse': ICONO.heartbeat,
  droplet: ICONO.drop,
  shield: ICONO.shield,
  thermometer: ICONO.thermometer,
  syringe: ICONO.syringe,
  scale: ICONO.scales,
  'shield-plus': ICONO['shield-plus'],
  'message-circle': ICONO.chat,
  truck: ICONO.truck,
  moon: ICONO.moon,
  flask: ICONO.flask,
  activity: ICONO.activity,
  stethoscope: ICONO.stethoscope,
  pill: ICONO.pill,
};

export function iconoServicio(clave) {
  return ICONOS[clave] || ICONO.info;
}

// Icono por lo que es el servicio (test de paludismo, tensión, embarazo, glucosa)
// y, si no hay coincidencia, la clave del catálogo.
export function iconoDeServicio(servicio) {
  const texto = normalizar(terminosServicio(servicio).join(' '));
  if (/paludismo|malaria/.test(texto)) return ICONO.testtube;
  if (/tension|arterial|hipertension/.test(texto)) return ICONO.heartbeat;
  if (/embarazo|gestacion/.test(texto)) return ICONO.female;
  if (/glucosa|azucar|glucemia|diabetes/.test(texto)) return ICONO.drop;
  return iconoServicio(servicio?.icono);
}

export const xaf = (n) => Number(n || 0).toLocaleString('es-ES', { useGrouping: 'always' });

// Catálogo editable desde administración
export async function cargarServicios() {
  const rows = await base44.entities.CatalogoServicios.list().catch(() => []);
  return (rows || [])
    .filter((s) => s.activo !== false && s.nombre)
    .sort((a, b) => (a.orden ?? 99) - (b.orden ?? 99));
}

// Qué ofrece cada farmacia (solo lo que sí ofrece)
export async function cargarServiciosFarmacias() {
  const rows = await base44.entities.ServicioFarmacia.list().catch(() => []);
  return (rows || []).filter((r) => r.disponible !== 'no');
}

export function terminosServicio(servicio) {
  return [servicio?.nombre, ...(servicio?.sinonimos || [])].filter(Boolean);
}

// Busca el servicio que corresponde a lo escrito ("tension", "azucar", "test palu").
// Los sinónimos de varias palabras solo cuentan con la frase completa.
export function buscarServicio(servicios, texto) {
  if (normalizar(texto).length < 3) return null;
  return mejorCoincidencia(texto, servicios, terminosServicio);
}

// Categoría del catálogo que acompaña a un servicio: al buscar "tensión" también
// se ofrecen los medicamentos para la hipertensión (y lo mismo con la glucosa).
const CATEGORIA_DEL_SERVICIO = [
  { categoria: 'hipertension', patron: /tension|arterial|hipertension/ },
  { categoria: 'diabetes', patron: /glucosa|azucar|glucemia|diabetes/ },
];

export function categoriaMedicamentos(servicio) {
  if (!servicio) return '';
  const texto = normalizar(terminosServicio(servicio).join(' '));
  return CATEGORIA_DEL_SERVICIO.find((c) => c.patron.test(texto))?.categoria || '';
}

export function servicioDe(servicios, id) {
  return (servicios || []).find((s) => s.id === id) || null;
}

// Nombre corto para chips y etiquetas pequeñas
export function etiquetaCorta(servicio) {
  const n = servicio?.nombre || '';
  if (/paludismo/i.test(n)) return 'Test paludismo';
  if (/tensi[oó]n/i.test(n)) return 'Tensión';
  if (/embarazo/i.test(n)) return 'Test embarazo';
  if (/glucosa/i.test(n)) return 'Glucosa';
  if (/vih/i.test(n)) return 'Test VIH';
  if (/tifoidea/i.test(n)) return 'Tifoidea';
  if (/inyecc/i.test(n)) return 'Inyecciones';
  if (/vacun/i.test(n)) return 'Vacunas';
  if (/peso/i.test(n)) return 'Peso bebés';
  if (/consejo/i.test(n)) return 'Consulta';
  if (/domicilio/i.test(n)) return 'Domicilio';
  if (/24 horas/i.test(n)) return '24 h';
  return n;
}

// { farmaciaId: [registros de servicio] }
export function mapaServicios(registros) {
  const map = {};
  for (const r of registros || []) {
    if (r.disponible === 'no') continue;
    (map[r.farmacia_id] = map[r.farmacia_id] || []).push(r);
  }
  return map;
}

// Lista lista para pintar: [{ servicio, registro }] de una farmacia
export function serviciosDeFarmacia(registros, servicios, farmaciaId) {
  return (registros || [])
    .filter((r) => r.farmacia_id === farmaciaId && r.disponible !== 'no')
    .map((registro) => ({ registro, servicio: servicioDe(servicios, registro.servicio_id) }))
    .filter((x) => x.servicio)
    .sort((a, b) => (a.servicio.orden ?? 99) - (b.servicio.orden ?? 99));
}

export function numeroWhatsapp(telefono = '') {
  const digits = String(telefono).replace(/\D/g, '');
  if (!digits) return null;
  return digits.startsWith('240') ? digits : `240${digits}`;
}

// Los servicios sensibles (embarazo, VIH) usan un mensaje neutro
export function mensajeServicio(servicio) {
  if (servicio?.es_sensible) return 'Hola, quería consultar por un servicio de la farmacia.';
  return `Hola, quería consultar por ${servicio?.nombre || 'un servicio'} de la farmacia.`;
}

// Cuenta la búsqueda del servicio (una vez por servicio y ciudad en la sesión).
// Nunca se guarda nada en el historial del dispositivo.
const CLAVE_SESION = 'fg_servicios_buscados';

export function registrarBusquedaServicio(servicio, ciudad) {
  if (!servicio?.id || !ciudad) return;
  const clave = `${servicio.id}|${ciudad}`;
  try {
    const vistas = JSON.parse(sessionStorage.getItem(CLAVE_SESION) || '{}');
    if (vistas[clave]) return;
    vistas[clave] = 1;
    sessionStorage.setItem(CLAVE_SESION, JSON.stringify(vistas));
  } catch {
    return;
  }
  base44.entities.BusquedaServicio.create({
    servicio_id: servicio.id,
    servicio_nombre: servicio.nombre,
    ciudad,
    dia: new Date().toISOString().slice(0, 10),
    veces: 1,
  }).catch(() => {});
}