// Caché del catálogo público en el propio dispositivo: permite buscar y ver
// farmacias sin conexión, con la fecha de los datos guardados.
const KEY = 'farmaguinea_catalogo';

export function leerCachePublica() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!raw || !raw.ts || !raw.datos) return null;
    return raw;
  } catch {
    return null;
  }
}

export function guardarCachePublica(datos) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ts: Date.now(), datos }));
  } catch { /* sin espacio: seguimos con la red */ }
}

export function fechaCache() {
  const c = leerCachePublica();
  if (!c) return null;
  return new Date(c.ts).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
}