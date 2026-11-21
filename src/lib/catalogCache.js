// Caché de datos públicos en el propio dispositivo: permite buscar en el catálogo y
// consultar los teléfonos y horarios de las farmacias sin conexión, con la fecha de
// los datos guardados.
const KEY = 'farmaguinea_catalogo';

const CAMPOS_FARMACIA = [
  'id', 'name', 'phone', 'whatsapp', 'address', 'street', 'city', 'reference_point',
  'weekly_schedule', 'duty_shifts', 'is_24h', 'latitude', 'longitude', 'verified', 'estado',
];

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
    const farmacias = (datos?.pharmacies || []).map((p) => {
      const fila = {};
      CAMPOS_FARMACIA.forEach((c) => { if (p[c] !== undefined) fila[c] = p[c]; });
      return fila;
    });
    localStorage.setItem(KEY, JSON.stringify({ ts: Date.now(), datos: { ...datos, farmacias } }));
  } catch { /* sin espacio: seguimos con la red */ }
}

// Farmacias guardadas (nombre, teléfono, WhatsApp, dirección, horario, ciudad, barrio).
export function leerFarmaciasOffline() {
  const cache = leerCachePublica();
  return cache?.datos?.farmacias || [];
}

export function fechaCache() {
  const c = leerCachePublica();
  if (!c) return null;
  return new Date(c.ts).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
}