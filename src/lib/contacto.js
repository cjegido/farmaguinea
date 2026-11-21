// Contacto publico de FarmaGuinea. Un solo numero para todos los botones.
export const WHATSAPP_FARMAGUINEA = '240555808970';
export const WHATSAPP_TEXTO = '+240 555 808 970';
export const TELEFONO_FARMAGUINEA = '+240555808970';

export function enlaceWhatsAppFarmaGuinea(mensaje) {
  return `https://wa.me/${WHATSAPP_FARMAGUINEA}?text=${encodeURIComponent(mensaje || 'Hola FarmaGuinea')}`;
}

export const HORARIO_SOPORTE = 'L–V 08:00–20:00 · S 09:00–14:00';

export function waSoporte() {
  return enlaceWhatsAppFarmaGuinea('Hola FarmaGuinea, necesito ayuda con el registro de mi farmacia.');
}