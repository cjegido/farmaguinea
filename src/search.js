'use strict';

const MAX_SEARCH_TERMS = 5;

// Normaliza texto para buscar sin importar acentos/mayúsculas.
function normalize(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function asArray(v) {
  if (Array.isArray(v)) return v;
  if (v == null) return [];
  return [v];
}

function editDistance(a, b, stopAfter) {
  if (Math.abs(a.length - b.length) > stopAfter) return stopAfter + 1;
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j += 1) {
      current[j] = Math.min(
        current[j - 1] + 1,
        previous[j] + 1,
        previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
      rowMin = Math.min(rowMin, current[j]);
    }
    if (rowMin > stopAfter) return stopAfter + 1;
    previous = current;
  }
  return previous[b.length];
}

function fuzzyScore(haystacks, query) {
  const terms = query.split(' ').filter(Boolean);
  let totalDistance = 0;
  for (const term of terms) {
    const maxDistance = term.length >= 4 ? 2 : 1;
    let best = maxDistance + 1;
    for (const haystack of haystacks) {
      for (const word of haystack.split(/[^a-z0-9]+/).filter(Boolean)) {
        if (Math.abs(word.length - term.length) > maxDistance) continue;
        best = Math.min(best, editDistance(term, word, maxDistance));
      }
    }
    if (best > maxDistance) return 0;
    totalDistance += best;
  }
  return terms.length ? Math.max(1, 20 - totalDistance) : 0;
}

// Busca medicamentos por nombre comercial, principio activo, sinónimos o concentración.
function searchMedications(meds, q) {
  const nq = normalize(q);
  if (nq.length < 2) return [];
  const terms = nq.split(' ').map((term) => {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(
      `${/^\d/.test(term) ? '(?:^|[^\\d.,])' : ''}${escaped}${/\d$/.test(term) ? '(?![\\d.,])' : ''}`
    );
  });
  const scored = meds
    .filter((m) => m.activo)
    .map((m) => {
      const haystacks = [
        m.nombre_comercial,
        m.concentracion,
        m.laboratorio,
        ...asArray(m.principio_activo),
        ...asArray(m.sinonimos),
      ].map(normalize);
      let score = 0;
      for (const h of haystacks) {
        if (!h) continue;
        if (h === nq) score = Math.max(score, 100);
        else if (h.startsWith(nq)) score = Math.max(score, 70);
        else if (h.includes(nq)) score = Math.max(score, 40);
      }
      if (terms.length > 1 && terms.every((term) => haystacks.some((h) => term.test(h)))) {
        score = Math.max(score, 30);
      }
      return { m, score, haystacks };
    });
  const exact = scored.filter((item) => item.score > 0);
  const results = exact.length
    ? exact
    : scored.map((item) => ({ ...item, score: fuzzyScore(item.haystacks, nq) })).filter((item) => item.score > 0);
  return results
    .sort((a, b) => b.score - a.score || a.m.nombre_comercial.localeCompare(b.m.nombre_comercial))
    .map((item) => item.m);
}

function searchMedicationSuggestions(meds, q, limit = 6) {
  const nq = normalize(q);
  return searchMedications(meds, q)
    .sort((a, b) => {
      const nameRank = (medicine) => {
        const name = normalize(medicine.nombre_comercial);
        return name === nq ? 0 : name.startsWith(nq) ? 1 : 2;
      };
      return nameRank(a) - nameRank(b);
    })
    .slice(0, limit);
}

function combineMedicationResults(groups) {
  const seen = new Set();
  const results = [];
  for (const group of groups) {
    for (const medication of group) {
      if (seen.has(medication.id)) continue;
      seen.add(medication.id);
      results.push(medication);
    }
  }
  return results;
}

// Encuentra un síntoma por nombre o sinónimo.
function matchSymptom(symptoms, q) {
  const nq = normalize(q);
  return symptoms.find((s) => {
    if (!s.activo) return false;
    if (normalize(s.nombre) === nq || normalize(s.nombre).includes(nq)) return true;
    return asArray(s.sinonimos).some((syn) => normalize(syn) === nq || normalize(syn).includes(nq));
  }) || null;
}

// Medicamentos cuyos principios activos coinciden con una lista de principios.
function medicationsForPrincipios(meds, principios) {
  const wanted = asArray(principios).map(normalize);
  if (!wanted.length) return [];
  return meds.filter((m) => {
    if (!m.activo || m.excluir_de_busqueda_por_sintoma) return false;
    const mine = asArray(m.principio_activo).map(normalize);
    return mine.some((p) => wanted.some((w) => p === w || p.includes(w) || w.includes(p)));
  });
}

function matchesService(service, query) {
  const term = normalize(query);
  return term.length >= 2 && [service.nombre, ...asArray(service.sinonimos)]
    .some(label => normalize(label).includes(term));
}

const searchApi = {
  matchesService,
  MAX_SEARCH_TERMS,
  normalize,
  asArray,
  searchMedications,
  searchMedicationSuggestions,
  combineMedicationResults,
  matchSymptom,
  medicationsForPrincipios,
};

if (typeof module !== 'undefined' && module.exports) module.exports = searchApi;
else globalThis.FarmaSearch = searchApi;
