import { normalizar } from '@/lib/catalogo';

// Busqueda tolerante: ignora tildes, mayusculas, espacios y signos; admite faltas
// de ortografia habituales y entiende sinonimos, categorias y sintomas.

// Sintomas y palabras populares -> terminos que existen en el catalogo maestro.
export const SINTOMAS = {
  paludismo: ['antipaludico', 'artemeter', 'lumefantrina', 'artesunato', 'quinina', 'coartem', 'malaria'],
  malaria: ['antipaludico', 'artemeter', 'lumefantrina', 'artesunato', 'quinina', 'coartem'],
  fiebre: ['analgesico', 'paracetamol', 'ibuprofeno', 'antipiretico'],
  dolor: ['analgesico', 'paracetamol', 'ibuprofeno', 'diclofenaco', 'naproxeno', 'tramadol'],
  cabeza: ['analgesico', 'paracetamol', 'ibuprofeno', 'aspirina'],
  tos: ['jarabe', 'dextrometorfano', 'ambroxol', 'bromhexina', 'salbutamol'],
  garganta: ['antibiotico', 'amoxicilina', 'antiinflamatorio'],
  diarrea: ['rehidratacion', 'sro', 'sales', 'loperamida', 'zinc'],
  vomito: ['rehidratacion', 'sro', 'metoclopramida'],
  alergia: ['antihistaminico', 'cetirizina', 'loratadina', 'clorfenamina'],
  infeccion: ['antibiotico', 'amoxicilina', 'azitromicina', 'ciprofloxacino'],
  tension: ['hipertension', 'amlodipino', 'enalapril', 'atenolol', 'losartan', 'captopril'],
  azucar: ['diabetes', 'metformina', 'insulina', 'glibenclamida'],
  parasitos: ['antiparasitario', 'albendazol', 'mebendazol', 'ivermectina'],
  hongos: ['antimicotico', 'clotrimazol', 'fluconazol', 'terbinafina'],
  herida: ['antiseptico', 'povidona', 'clorhexidina'],
  ninos: ['pediatria', 'jarabe', 'gotas', 'suspension'],
};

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

export function buscarMedicamentos(medicines, query) {
  const q = normalizar(query);
  if (q.length < 2) return { resultados: [], sintoma: null, soloSintoma: false };

  const sintoma = Object.keys(SINTOMAS).find((s) => q.length >= 3 && (s.startsWith(q) || q.includes(s)));
  const terminos = sintoma ? SINTOMAS[sintoma] : [];

  const scored = [];
  (medicines || []).forEach((m) => {
    let score = puntuar(m, q);
    if (sintoma) {
      const heno = normalizar([m.name, m.active_ingredient, m.category, ...(m.sinonimos || [])].join(' '));
      if (terminos.some((t) => heno.includes(t))) score = Math.max(score, 35);
    }
    if (score > 0) scored.push({ m, score });
  });

  scored.sort((a, b) => b.score - a.score);
  return {
    resultados: scored.map((s) => s.m),
    sintoma,
    soloSintoma: !!sintoma && scored.every((s) => s.score < 50),
  };
}

// Primeros resultados y, aparte, alternativas con el mismo principio activo (mas baratas primero).
export function agrupar(resultados, medicines, stats = {}) {
  const principales = resultados.slice(0, 5);
  const ids = new Set(principales.map((m) => m.id));
  const principios = new Set();
  principales.forEach((m) => {
    tokens(m.active_ingredient || m.generic_name).forEach((t) => {
      if (t.length > 4) principios.add(t);
    });
  });

  const alternativas = principios.size
    ? (medicines || [])
        .filter((m) => !ids.has(m.id) && tokens(m.active_ingredient || m.generic_name).some((t) => principios.has(t)))
        .sort((a, b) => (stats[a.id]?.min ?? Number.MAX_SAFE_INTEGER) - (stats[b.id]?.min ?? Number.MAX_SAFE_INTEGER))
        .slice(0, 3)
    : [];

  return { principales, alternativas };
}