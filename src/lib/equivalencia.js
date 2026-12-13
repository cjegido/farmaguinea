// Equivalencia estricta entre medicamentos.
// Un principio activo es un termino COMPLETO: "acido clavulanico" nunca se parte en
// "acido" + "clavulanico". Solo se separan principios distintos (+, coma, "y").
import { normalizar } from '@/lib/catalogo';
import { dosisDe } from '@/lib/dosis';

export { dosisDe };

function listaPrincipios(med) {
  const bruto = med?.principios ?? med?.principio_activo ?? med?.active_ingredient ?? med?.generic_name ?? '';
  if (Array.isArray(bruto)) return bruto;
  return String(bruto).split(/\s*(?:\+|,|;|\/|\by\b)\s*/i);
}

// Principios activos normalizados como terminos completos.
export function principiosActivos(med) {
  return listaPrincipios(med)
    .map((p) => normalizar(p)
      .replace(/\d+(?:\.\d+)?\s*(mg|mcg|ug|g|ml|ui|%)/g, ' ')
      .replace(/\s+/g, ' ')
      .trim())
    .filter((p) => p.length > 2);
}

// Clave de equivalencia: mismos principios (sin importar el orden) + misma dosis.
export function claveEquivalencia(med) {
  const principios = [...new Set(principiosActivos(med))].sort().join('+');
  const dosis = dosisDe(med).join('+');
  return `${principios}|${dosis}`;
}

const ORALES_SOLIDOS = new Set(['comprimido', 'capsula']);

function formaDe(med) {
  return normalizar(med?.forma_farmaceutica || med?.forma || '').replace(/s$/, '');
}

// Misma forma, o comprimido y capsula entre si (ambos orales solidos).
export function formasCompatibles(a, b) {
  const fa = formaDe(a);
  const fb = formaDe(b);
  if (fa === fb) return true;
  return ORALES_SOLIDOS.has(fa) && ORALES_SOLIDOS.has(fb);
}

export function sonEquivalentes(a, b) {
  if (!a || !b || a.id === b.id) return false;
  const ca = claveEquivalencia(a);
  const cb = claveEquivalencia(b);
  const [principios, dosis] = ca.split('|');
  if (!principios || !dosis) return false;
  if (ca !== cb) return false;
  return formasCompatibles(a, b);
}