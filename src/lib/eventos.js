// Eventos de la parte publica (apariciones en busquedas y clics de contacto).
// Se envian una sola vez por sesion para no inflar las estadisticas.
import { base44 } from '@/api/base44Client';

const SENT_KEY = 'fg_eventos_sesion';

function yaEnviado(clave) {
  try {
    const enviados = JSON.parse(sessionStorage.getItem(SENT_KEY) || '{}');
    if (enviados[clave]) return true;
    enviados[clave] = 1;
    sessionStorage.setItem(SENT_KEY, JSON.stringify(enviados));
    return false;
  } catch {
    return false;
  }
}

export function registrarEventos(eventos) {
  const lista = (eventos || []).filter((e) => {
    if (!e?.farmacia_id || !e?.tipo) return false;
    return !yaEnviado(`${e.farmacia_id}|${e.tipo}|${e.medicamento_id || ''}`);
  });
  if (!lista.length) return;
  base44.functions.invoke('registrarEventoFarmacia', { eventos: lista }).catch(() => {});
}