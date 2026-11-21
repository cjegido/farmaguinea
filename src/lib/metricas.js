// Cifra real de uso: una búsqueda de medicamento por sesión y ciudad.
// Se usa para enseñar a las farmacias cuánta gente busca en su ciudad.
import { base44 } from '@/api/base44Client';

const KEY = 'fg_busqueda_ciudad';

export function registrarBusquedaCiudad(ciudad) {
  if (!ciudad) return;
  try {
    if (sessionStorage.getItem(KEY)) return;
    sessionStorage.setItem(KEY, ciudad);
  } catch {
    return;
  }
  base44.entities.BusquedaMedicamento.create({
    ciudad,
    dia: new Date().toISOString().slice(0, 10),
  }).catch(() => {});
}