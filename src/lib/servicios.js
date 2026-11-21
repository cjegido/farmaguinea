// Servicios de farmacia (tests rápidos, tensión, inyecciones…): catálogo,
// búsqueda por nombre o sinónimos y utilidades compartidas.
import {
  Bug, Baby, HeartPulse, Droplet, Shield, Thermometer, Syringe, Scale,
  ShieldPlus, MessageCircle, Truck, Moon, FlaskConical, Activity, Stethoscope, Pill, Info,
} from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { normalizar } from '@/lib/catalogo';

const ICONOS = {
  bug: Bug,
  baby: Baby,
  'heart-pulse': HeartPulse,
  droplet: Droplet,
  shield: Shield,
  thermometer: Thermometer,
  syringe: Syringe,
  scale: Scale,
  'shield-plus': ShieldPlus,
  'message-circle': MessageCircle,
  truck: Truck,
  moon: Moon,
  flask: FlaskConical,
  activity: Activity,
  stethoscope: Stethoscope,
  pill: Pill,
};

export function iconoServicio(clave) {
  return ICONOS[clave] || Info;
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

// Busca el servicio que corresponde a lo escrito ("tension", "azucar", "test palu")
export function buscarServicio(servicios, texto) {
  const q = normalizar(texto);
  if (q.length < 3) return null;
  let mejor = null;
  let puntos = 0;
  for (const s of servicios || []) {
    for (const t of terminosServicio(s)) {
      const term = normalizar(t);
      if (!term) continue;
      const palabras = term.split(/[^a-z0-9]+/).filter(Boolean);
      let p = 0;
      if (term === q) p = 100;
      else if (term.startsWith(q)) p = 80;
      else if (q.startsWith(term) && term.length >= 4) p = 70;
      else if (palabras.includes(q)) p = 60;
      else if (q.length >= 4 && palabras.some((w) => w.startsWith(q))) p = 55;
      if (p > puntos) { puntos = p; mejor = s; }
    }
  }
  return mejor;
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