import {
  Bug, Bug as Virus, Thermometer, Droplet, Milk, FlaskConical, Stethoscope, Activity, Shield, HeartPulse, Pill, Moon, Info
} from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { normalizar } from '@/lib/catalogo';
import { principiosActivos } from '@/lib/equivalencia';
import { formaRank } from '@/lib/search';

// Dolencias comunes (paludismo, tifoidea, brucelosis…): tarjeta destacada,
// test en farmacias o laboratorios, medicamentos y avisos. Todo editable
// desde el panel de administración.
const ICONOS = {
  bug: Bug,
  virus: Virus,
  thermometer: Thermometer,
  droplet: Droplet,
  milk: Milk,
  flask: FlaskConical,
  stethoscope: Stethoscope,
  activity: Activity,
  shield: Shield,
  'heart-pulse': HeartPulse,
  pill: Pill,
  moon: Moon,
};

export const CLAVES_ICONO = Object.keys(ICONOS);

export function iconoDolencia(clave) {
  return ICONOS[clave] || Info;
}

export async function cargarDolencias() {
  const rows = await base44.entities.Dolencia.list().catch(() => []);
  return (rows || [])
    .filter((d) => d.activo !== false && d.nombre)
    .sort((a, b) => (a.orden ?? 99) - (b.orden ?? 99));
}

// Dolencia que corresponde a lo escrito (nombre, nombre corto o sinónimos)
export function buscarDolencia(texto, dolencias) {
  const q = normalizar(texto);
  if (q.length < 3) return null;
  let mejor = null;
  (dolencias || []).forEach((d) => {
    const claves = [d.nombre, d.nombre_corto, ...(d.sinonimos || [])]
      .map(normalizar)
      .filter((c) => c.length >= 3);
    claves.forEach((c) => {
      // La parte escrita tiene que cubrir buena parte del nombre: así "fiebre"
      // no se lleva "fiebre de malta" (esa búsqueda sigue siendo un síntoma).
      const ratio = q.length / c.length;
      let rango = 0;
      if (c === q) rango = 4;
      else if (c.startsWith(q) && ratio >= 0.5) rango = 3;
      else if (q.startsWith(c) && c.length >= 4) rango = 2;
      else if (q.length >= 4 && ratio >= 0.5 && c.includes(q)) rango = 1;
      if (!rango) return;
      if (!mejor || rango > mejor.rango || (rango === mejor.rango && c.length > mejor.longitud)) {
        mejor = { dolencia: d, rango, longitud: c.length };
      }
    });
  });
  return mejor ? mejor.dolencia : null;
}

const OPIOIDES = [
  'tramadol', 'codeina', 'morfina', 'fentanilo', 'oxicodona', 'hidromorfona',
  'buprenorfina', 'metadona', 'tapentadol', 'dihidrocodeina', 'petidina',
];

// Medicamentos del catálogo que contienen esos principios activos.
// Ventanilla libre: nunca con receta, ni inyectables, ni opioides.
export function medicamentosPorPrincipio(medicines, principios, { soloVentaLibre = true } = {}) {
  const objetivos = (principios || []).map(normalizar).filter(Boolean);
  if (!objetivos.length) return [];

  const encontrados = [];
  (medicines || []).forEach((m) => {
    if (soloVentaLibre && (m.requires_prescription || m.excluir_de_busqueda_por_sintoma)) return;
    const activos = principiosActivos(m);
    if (activos.some((p) => OPIOIDES.some((o) => p.includes(o)))) return;
    if (soloVentaLibre) {
      const forma = normalizar(m.forma_farmaceutica || '');
      const nombre = normalizar(m.name || '');
      if (forma.includes('inyectable') || nombre.includes('inyectable') || nombre.includes('ampolla')) return;
    }
    const indice = objetivos.findIndex((o) => activos.some((p) => p === o || p.includes(o) || o.includes(p)));
    if (indice < 0) return;
    encontrados.push({
      m,
      indice,
      combinacion: activos.length > 1 ? 1 : 0,
      forma: formaRank(m),
    });
  });

  encontrados.sort((a, b) => a.combinacion - b.combinacion
    || a.forma - b.forma
    || a.indice - b.indice
    || normalizar(a.m.name).localeCompare(normalizar(b.m.name)));

  return encontrados.map((e) => e.m);
}

// Una búsqueda y un clic en el test por sesión (para las estadísticas)
export function registrarEventoDolencia(dolencia, ciudad, tipo = 'busqueda') {
  if (!dolencia?.id) return;
  const clave = `fg_dolencia_${tipo}_${dolencia.id}`;
  try {
    if (sessionStorage.getItem(clave)) return;
    sessionStorage.setItem(clave, '1');
  } catch {
    return;
  }
  base44.entities.EventoDolencia.create({
    dolencia_id: dolencia.id,
    dolencia_nombre: dolencia.nombre || '',
    ciudad: ciudad || '',
    tipo,
    dia: new Date().toISOString().slice(0, 10),
  }).catch(() => {});
}