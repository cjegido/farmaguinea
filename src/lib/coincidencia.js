// Coincidencia entre lo que escribe el visitante y los nombres o sinonimos del
// catalogo (dolencias, servicios, sintomas). Ignora tildes y mayusculas.
//
// Regla clave: un sinonimo de varias palabras solo cuenta si la busqueda contiene
// la frase completa. Asi "fiebre" no se lleva "fiebre de malta" (brucelosis),
// pero "fiebre de malta" si la encuentra.
import { normalizar } from '@/lib/catalogo';

export function puntuarTermino(consulta, termino) {
  const q = normalizar(consulta);
  const c = normalizar(termino);
  if (!q || !c) return 0;
  if (c === q) return 100;

  const palabrasQ = q.split(' ').filter(Boolean);
  const palabrasC = c.split(' ').filter(Boolean);

  // Nombre o sinonimo de varias palabras: frase completa
  if (palabrasC.length > 1) {
    if (` ${q} `.includes(` ${c} `)) return 90;
    // Mientras se escribe la frase ("fiebre de mal" → "fiebre de malta")
    if (palabrasQ.length > 1 && c.startsWith(q)) return 70;
    return 0;
  }

  // Una sola palabra: se admite mientras se escribe ("tifo" → "tifoidea")
  if (q.length >= 3 && c.startsWith(q)) return 85;
  // La busqueda contiene esa palabra ("fiebre tifoidea" contiene "tifoidea")
  if (palabrasQ.length > 1 && palabrasQ.includes(c)) return 75;
  return 0;
}

// Elige el elemento con el mejor acierto; a igual acierto, el nombre mas largo.
export function mejorCoincidencia(consulta, items, claves) {
  let mejor = null;
  (items || []).forEach((item) => {
    (claves(item) || []).filter(Boolean).forEach((clave) => {
      const puntos = puntuarTermino(consulta, clave);
      if (!puntos) return;
      const longitud = normalizar(clave).length;
      if (!mejor || puntos > mejor.puntos || (puntos === mejor.puntos && longitud > mejor.longitud)) {
        mejor = { item, puntos, longitud };
      }
    });
  });
  return mejor ? mejor.item : null;
}