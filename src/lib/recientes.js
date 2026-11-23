import { normalizar } from '@/lib/catalogo';

// Ultimas busquedas guardadas en el propio dispositivo (nunca medicamentos sensibles).
const KEY = 'farmaguinea_recientes';
const MAX = 5;

export function leerRecientes() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(raw) ? raw.slice(0, MAX) : [];
  } catch {
    return [];
  }
}

export function borrarRecientes() {
  try { localStorage.removeItem(KEY); } catch { /* sin acceso */ }
  return [];
}

export function guardarReciente(texto, sensible = false) {
  if (!texto || sensible) return leerRecientes();
  const limpio = texto.trim();
  if (!limpio) return leerRecientes();
  const lista = [limpio, ...leerRecientes().filter((t) => normalizar(t) !== normalizar(limpio))].slice(0, MAX);
  try { localStorage.setItem(KEY, JSON.stringify(lista)); } catch { /* sin espacio */ }
  return lista;
}