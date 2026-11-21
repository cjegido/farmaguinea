import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { BARRIOS } from '@/lib/zona';

// Barrios: lista base del codigo + los que se anaden desde administracion o los que
// escriben los visitantes con "Otro barrio".
let cache = null;

export async function cargarBarrios() {
  if (cache) return cache;
  const rows = await base44.entities.Barrio.list().catch(() => []);
  const mapa = {};
  Object.entries(BARRIOS).forEach(([ciudad, lista]) => { mapa[ciudad] = [...lista]; });
  (rows || []).filter((b) => b.activo !== false && b.ciudad && b.nombre).forEach((b) => {
    if (!mapa[b.ciudad]) mapa[b.ciudad] = [];
    if (!mapa[b.ciudad].some((x) => x.toLowerCase() === b.nombre.toLowerCase())) {
      mapa[b.ciudad].push(b.nombre);
    }
  });
  cache = mapa;
  return mapa;
}

export function invalidarBarrios() {
  cache = null;
}

// Guarda un barrio escrito a mano para ampliar la lista (no bloquea la experiencia).
export async function guardarBarrio(ciudad, nombre, origen = 'visitante') {
  const limpio = (nombre || '').trim();
  if (!ciudad || limpio.length < 2) return;
  try {
    const existentes = await base44.entities.Barrio.filter({ ciudad });
    if ((existentes || []).some((b) => (b.nombre || '').toLowerCase() === limpio.toLowerCase())) return;
    await base44.entities.Barrio.create({ ciudad, nombre: limpio, origen, activo: true });
    invalidarBarrios();
  } catch { /* si falla, el barrio se sigue usando en este dispositivo */ }
}

export function useBarrios() {
  const [mapa, setMapa] = useState(cache);
  useEffect(() => {
    let vivo = true;
    cargarBarrios().then((m) => { if (vivo) setMapa(m); });
    return () => { vivo = false; };
  }, []);
  return mapa;
}