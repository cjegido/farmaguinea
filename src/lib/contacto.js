// Contacto publico de FarmaGuinea por WhatsApp.
// Si se define el numero, los botones escriben directamente; si no, abren WhatsApp
// con el mensaje ya escrito (mismo comportamiento que el buscador).
export const WA_FARMAGUINEA = '';

export function waLink(texto) {
  const mensaje = encodeURIComponent(texto || 'Hola FarmaGuinea');
  return WA_FARMAGUINEA ? `https://wa.me/${WA_FARMAGUINEA}?text=${mensaje}` : `https://wa.me/?text=${mensaje}`;
}

export const HORARIO_SOPORTE = 'L–V 08:00–20:00 · S 09:00–14:00';

export function waSoporte() {
  return waLink('Hola FarmaGuinea, necesito ayuda con el registro de mi farmacia.');
}