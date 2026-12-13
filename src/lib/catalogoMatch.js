// Emparejamiento tolerante de nombres de medicamentos con el catalogo maestro.
import { normalizar } from '@/lib/catalogo';

function distancia(a, b) {
  if (a === b) return 0;
  if (!a.length || !b.length) return Math.max(a.length, b.length);
  let previa = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const actual = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const coste = a[i - 1] === b[j - 1] ? 0 : 1;
      actual[j] = Math.min(previa[j] + 1, actual[j - 1] + 1, previa[j - 1] + coste);
    }
    previa = actual;
  }
  return previa[b.length];
}

// Concentracion escrita dentro del nombre del catalogo (p. ej. "Paracetamol 500mg").
function concentracionEnTexto(texto) {
  const m = normalizar(texto).match(/(\d+(?:[.,]\d+)?(?:\/\d+(?:[.,]\d+)?)?)(mg|g|ml|mcg|ui|%)/);
  return m ? `${m[1]}${m[2]}` : '';
}

export function puntuar(fila, med) {
  const nombre = normalizar(fila?.nombre);
  const principio = normalizar(fila?.principio_activo);
  const concentracion = normalizar(fila?.concentracion);

  const medNombre = normalizar(med?.nombre_comercial);
  const medPrincipios = (med?.principio_activo || []).map(normalizar).filter(Boolean);
  const sinonimos = (med?.sinonimos || []).map(normalizar).filter(Boolean);
  const medConcentracion = normalizar(med?.concentracion) || concentracionEnTexto(med?.nombre_comercial);

  if (!nombre && !principio) return 0;

  let score = 0;
  if (nombre && nombre === medNombre) score = 1;
  else if (sinonimos.some((s) => s === nombre)) score = 0.95;
  else if (nombre && medNombre && nombre.length > 3 && (medNombre.includes(nombre) || nombre.includes(medNombre))) score = 0.9;
  else if (sinonimos.some((s) => s.length > 3 && nombre && (s.includes(nombre) || nombre.includes(s)))) score = 0.85;
  else if (nombre && medNombre && distancia(nombre, medNombre) <= 2) score = 0.78;
  else if (principio && medPrincipios.some((p) => p === principio || p.includes(principio) || principio.includes(p))) {
    score = concentracion && medConcentracion && concentracion === medConcentracion ? 0.8 : 0.68;
  }
  if (score === 0) return 0;

  // La concentracion manda: una dosis distinta baja puestos pero sigue siendo candidata.
  if (concentracion && medConcentracion) {
    score = concentracion === medConcentracion ? Math.min(1, score + 0.05) : Math.max(0.45, score - 0.15);
  }
  return score;
}

// Devuelve las mejores opciones del catalogo ordenadas por puntuacion.
export function candidatos(fila, catalogo, maximo = 5) {
  return (catalogo || [])
    .map((med) => ({ med, score: puntuar(fila, med) }))
    .filter((c) => c.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, maximo);
}

export function mejorCoincidencia(fila, catalogo, minimo = 0.68) {
  const lista = candidatos(fila, catalogo, 1);
  if (!lista.length || lista[0].score < minimo) return null;
  return lista[0];
}