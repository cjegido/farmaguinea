// Invitaciones de clientes a su farmacia de confianza.
// El código vive en el dispositivo (aunque el visitante no tenga cuenta) y el
// enlace se comparte por WhatsApp para que la farmacia se registre sola.
import { base44 } from '@/api/base44Client';

export const SITIO = 'https://farmaguinea.com';
const CODES_KEY = 'farmaguinea_invitaciones';
const GRACIAS_KEY = 'farmaguinea_gracias_invitacion';
const ALFABETO = 'abcdefghjkmnpqrstuvwxyz23456789';

export function enlaceInvitacion(codigo) {
  return `${SITIO}/unete?inv=${codigo}`;
}

export function mensajeInvitacion(codigo, ciudad) {
  const lugar = ciudad || 'Guinea Ecuatorial';
  return `Hola 👋 Soy cliente de vuestra farmacia. Os recomiendo FarmaGuinea: una plataforma gratuita donde los clientes de ${lugar} buscan medicamentos y ven qué farmacias los tienen. Si os registráis, os encontrarán más clientes. Podéis uniros aquí: ${enlaceInvitacion(codigo)}`;
}

// WhatsApp sin número: el visitante elige a quién escribe (la farmacia, un amigo).
// Es el único enlace sin número del proyecto; los de contacto con FarmaGuinea
// llevan siempre el número del pie de página.
export function enlaceWhatsAppElegirContacto(mensaje) {
  return `https://wa.me/?text=${encodeURIComponent(mensaje || '')}`;
}

export function waInvitacion(codigo, ciudad) {
  return enlaceWhatsAppElegirContacto(mensajeInvitacion(codigo, ciudad));
}

export function leerInvitaciones() {
  try {
    const raw = JSON.parse(localStorage.getItem(CODES_KEY) || '[]');
    return Array.isArray(raw) ? raw.filter((i) => i?.codigo) : [];
  } catch {
    return [];
  }
}

function guardarInvitaciones(lista) {
  try { localStorage.setItem(CODES_KEY, JSON.stringify(lista.slice(0, 20))); } catch { /* modo privado */ }
}

function nuevoCodigo() {
  let codigo = '';
  for (let i = 0; i < 6; i += 1) {
    codigo += ALFABETO[Math.floor(Math.random() * ALFABETO.length)];
  }
  return codigo;
}

// Código del dispositivo: se crea la primera vez y no cambia.
export async function obtenerCodigoInvitacion({ ciudad, barrio, user } = {}) {
  const existente = leerInvitaciones()[0];
  if (existente?.codigo) return existente.codigo;

  const codigo = nuevoCodigo();
  guardarInvitaciones([{ codigo, ciudad: ciudad || '', fecha: new Date().toISOString() }]);
  base44.entities.Invitacion.create({
    codigo,
    ciudad: ciudad || '',
    barrio: barrio || '',
    usuario_id: user?.id || '',
    usuario_email: user?.email || '',
    usuario_nombre: user?.full_name || '',
    aperturas: 0,
    estado: 'enviada',
  }).catch(() => {});
  return codigo;
}

// Estado de las invitaciones hechas desde este dispositivo
export async function cargarMisInvitaciones() {
  const codigos = leerInvitaciones().map((i) => i.codigo).slice(0, 20);
  if (!codigos.length) return [];
  const res = await base44.functions.invoke('invitaciones', { accion: 'mis', codigos });
  return res?.data?.invitaciones || [];
}

export function resumenInvitaciones(lista) {
  const total = lista.length;
  const dentro = lista.filter((i) => i.estado === 'registrada' || i.estado === 'verificada').length;
  return { total, dentro };
}

// Aviso de agradecimiento una sola vez por farmacia verificada
export function invitacionPorAgradecer(lista) {
  let agradecidas = [];
  try { agradecidas = JSON.parse(localStorage.getItem(GRACIAS_KEY) || '[]'); } catch { /* modo privado */ }
  return lista.find((i) => i.estado === 'verificada' && i.farmacia_nombre && !agradecidas.includes(i.codigo)) || null;
}

export function marcarAgradecida(codigo) {
  let agradecidas = [];
  try { agradecidas = JSON.parse(localStorage.getItem(GRACIAS_KEY) || '[]'); } catch { /* modo privado */ }
  try { localStorage.setItem(GRACIAS_KEY, JSON.stringify([...new Set([...agradecidas, codigo])])); } catch { /* modo privado */ }
}