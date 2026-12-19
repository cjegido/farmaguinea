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
  return meds
    .filter((m) => m.activo)
    .map((m) => {
      const haystacks = [
        m.nombre_comercial,
        m.concentracion,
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
      return { m, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.m.nombre_comercial.localeCompare(b.m.nombre_comercial))
    .map((x) => x.m);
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

const searchApi = {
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
