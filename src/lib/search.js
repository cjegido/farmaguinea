import { normalizar } from '@/lib/catalogo';
import { principiosActivos, sonEquivalentes } from '@/lib/equivalencia';
import { SINTOMAS_INICIALES } from '@/lib/sintomas';

// Busqueda tolerante: ignora tildes, mayusculas, espacios y signos; admite faltas
// de ortografia habituales. Las busquedas por sintoma usan la tabla editable de
// administracion y solo devuelven medicamentos seguros y relevantes.

// Nunca se ofrecen en una busqueda por sintoma.
const OPIOIDES = [
  'tramadol', 'codeina', 'morfina', 'fentanilo', 'oxicodona', 'hidromorfona',
  'buprenorfina', 'metadona', 'tapentadol', 'dihidrocodeina', 'petidina',
];

const AVISO_BASE = 'Orientativo. Consulta siempre a tu farmacéutico.';

function distancia(a, b) {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i += 1) {
    const cur = [i];
    for (let j = 1; j <= n; j += 1) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

function tokens(texto) {
  return normalizar(texto).split(/[^a-z0-9]+/).filter((t) => t.length >= 2);
}

function coincideToken(q, objetivo) {
  if (!q || !objetivo) return false;
  if (objetivo.startsWith(q)) return true;
  if (q.length >= 5 && objetivo.length >= 5) {
    return distancia(q, objetivo) <= (q.length >= 8 ? 2 : 1);
  }
  return false;
}

export function puntuar(med, q) {
  if (!q) return 0;
  const nombre = normalizar(med?.name);
  const principio = normalizar([med?.active_ingredient, med?.generic_name].filter(Boolean).join(' '));
  const categoria = normalizar(med?.category);
  const sinonimos = (med?.sinonimos || []).map(normalizar);

  if (nombre === q) return 100;
  if (sinonimos.includes(q)) return 95;
  if (nombre.startsWith(q)) return 90;
  if (nombre.includes(q)) return 85;
  if (sinonimos.some((s) => s.includes(q))) return 75;
  if (principio.includes(q)) return 65;
  if (categoria && categoria.includes(q)) return 45;

  const qt = tokens(q);
  if (!qt.length) return 0;
  const objetivos = tokens([nombre, principio, categoria, ...sinonimos].join(' '));
  const aciertos = qt.filter((t) => objetivos.some((o) => coincideToken(t, o))).length;
  if (aciertos === qt.length) return 55;
  if (aciertos > 0) return 30;
  return 0;
}

// Sintoma de la tabla que corresponde a lo escrito (gana el nombre mas especifico).
export function buscarSintoma(query, sintomas) {
  const q = normalizar(query);
  if (q.length < 3) return null;
  const tabla = sintomas && sintomas.length ? sintomas : SINTOMAS_INICIALES;
  let mejor = null;
  tabla.filter((s) => s.activo !== false && s.nombre).forEach((s) => {
    const claves = [s.nombre, ...(s.sinonimos || [])].map(normalizar).filter((c) => c.length >= 3);
    claves.forEach((c) => {
      const coincide = c === q || c.startsWith(q) || q.startsWith(c) || (q.length >= 4 && c.includes(q));
      if (!coincide) return;
      if (!mejor || c.length > mejor.longitud) mejor = { sintoma: s, longitud: c.length };
    });
  });
  return mejor ? mejor.sintoma : null;
}

// Opioides, inyectables, con receta y exclusiones especiales quedan fuera.
export function esSeguroPorSintoma(med) {
  if (med?.requires_prescription) return false;
  if (med?.excluir_de_busqueda_por_sintoma) return false;
  const forma = normalizar(med?.forma_farmaceutica || '');
  const nombre = normalizar(med?.name || '');
  if (forma.includes('inyectable') || nombre.includes('ampolla') || nombre.includes('inyectable')) return false;
  const principios = principiosActivos(med);
  return !principios.some((p) => OPIOIDES.some((o) => p.includes(o)));
}

function buscarPorSintoma(medicines, sintoma, stats) {
  const objetivos = (sintoma.principios || []).map(normalizar).filter(Boolean);
  const formas = (sintoma.formas || []).map(normalizar).filter(Boolean);
  if (!objetivos.length) return [];

  const encontrados = [];
  (medicines || []).forEach((m) => {
    if (!esSeguroPorSintoma(m)) return;
    const principios = principiosActivos(m);
    const indice = objetivos.findIndex((o) => principios.some((p) => p === o || p.includes(o) || o.includes(p)));
    if (indice < 0) return;
    if (formas.length) {
      const forma = normalizar(m.forma_farmaceutica || '');
      if (!formas.some((f) => forma.includes(f))) return;
    }
    encontrados.push({
      m,
      indice,
      combinacion: principios.length > 1 ? 1 : 0,
      sinStock: stats[m.id]?.count > 0 ? 0 : 1,
    });
  });

  encontrados.sort((a, b) => a.indice - b.indice
    || a.combinacion - b.combinacion
    || a.sinStock - b.sinStock
    || normalizar(a.m.name).localeCompare(normalizar(b.m.name)));

  return encontrados.map((e) => e.m);
}

export function buscarMedicamentos(medicines, query, opciones = {}) {
  const { sintomas = null, stats = {} } = opciones;
  const q = normalizar(query);
  if (q.length < 2) return { resultados: [], sintoma: null, avisos: [], porSintoma: false };

  const sintoma = buscarSintoma(query, sintomas);
  if (sintoma) {
    return {
      resultados: buscarPorSintoma(medicines, sintoma, stats),
      sintoma,
      avisos: [AVISO_BASE, sintoma.aviso].filter(Boolean),
      porSintoma: true,
    };
  }

  const scored = [];
  (medicines || []).forEach((m) => {
    const score = puntuar(m, q);
    if (score > 0) scored.push({ m, score });
  });
  scored.sort((a, b) => b.score - a.score);

  return { resultados: scored.map((s) => s.m), sintoma: null, avisos: [], porSintoma: false };
}

// Primeros resultados y, aparte, solo los equivalentes reales (mismos principios,
// misma dosis y misma forma o comprimido/capsula).
export function agrupar(resultados, medicines, stats = {}) {
  const principales = resultados.slice(0, 5);
  const alternativas = [];

  principales.forEach((base) => {
    (medicines || []).forEach((m) => {
      if (principales.some((p) => p.id === m.id)) return;
      if (alternativas.some((a) => a.id === m.id)) return;
      if (!sonEquivalentes(base, m)) return;
      alternativas.push(m);
    });
  });

  alternativas.sort((a, b) =>
    (stats[a.id]?.min ?? Number.MAX_SAFE_INTEGER) - (stats[b.id]?.min ?? Number.MAX_SAFE_INTEGER));

  return { principales, alternativas: alternativas.slice(0, 3) };
}