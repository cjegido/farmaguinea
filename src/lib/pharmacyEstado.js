// Estado de verificacion de una farmacia y su visibilidad publica.
export const ESTADOS = {
  pendiente: { label: 'Pendiente', className: 'bg-amber-50 text-amber-800 ring-amber-200' },
  verificada: { label: 'Verificada', className: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
  suspendida: { label: 'Suspendida', className: 'bg-red-50 text-red-700 ring-red-200' },
  rechazada: { label: 'Rechazada', className: 'bg-slate-100 text-slate-600 ring-slate-200' },
};

export const ESTADO_OPCIONES = [
  { value: 'todas', label: 'Todos los estados' },
  { value: 'pendiente', label: 'Pendientes' },
  { value: 'verificada', label: 'Verificadas' },
  { value: 'suspendida', label: 'Suspendidas' },
  { value: 'rechazada', label: 'Rechazadas' },
];

// Las farmacias antiguas solo tienen el booleano "verified"
export function estadoDe(pharmacy) {
  if (!pharmacy) return 'pendiente';
  if (pharmacy.estado) return pharmacy.estado;
  return pharmacy.verified ? 'verificada' : 'pendiente';
}

export function estadoConfig(pharmacy) {
  return ESTADOS[estadoDe(pharmacy)] || ESTADOS.pendiente;
}

// Solo las farmacias verificadas (y no marcadas como prueba) salen en la parte publica
export function esFarmaciaPublica(pharmacy) {
  return !!pharmacy && pharmacy.es_prueba !== true && estadoDe(pharmacy) === 'verificada';
}