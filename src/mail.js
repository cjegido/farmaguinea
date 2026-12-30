'use strict';

// ============================================================
//  FarmaGuinea · Envío de correos (Nodemailer + SMTP de cPanel)
//  Config por .env: SMTP_HOST, SMTP_PORT, SMTP_SECURE (1/0),
//  SMTP_USER, SMTP_PASS, MAIL_FROM, ADMIN_EMAIL, BASE_URL.
//  Si no está configurado, no falla: solo registra en consola.
// ============================================================

let nodemailer = null;
try { nodemailer = require('nodemailer'); } catch (e) { /* dep no instalada aún */ }
const path = require('path');
const fs = require('fs');
const LOGO_PATH = path.join(__dirname, '..', 'public', 'icon-192.png');
const LOGO_OK = (() => { try { return fs.existsSync(LOGO_PATH); } catch (e) { return false; } })();

let transporter = null;

function configured() {
  return !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

function getTransport() {
  if (!nodemailer || !configured()) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 465),
      secure: process.env.SMTP_SECURE !== '0',
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      tls: { rejectUnauthorized: process.env.SMTP_TLS_INSECURE === '1' ? false : true },
    });
  }
  return transporter;
}

function baseUrl() {
  const url = process.env.NODE_ENV === 'production'
    ? 'https://farmaguinea.com'
    : process.env.BASE_URL || 'https://farmaguinea.com';
  return url.replace(/\/$/, '');
}

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Botón de acción (compatible con clientes de correo)
function button(url, text) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:22px 0 6px"><tr><td style="border-radius:10px;background:#0a7553">
    <a href="${url}" style="display:inline-block;padding:13px 26px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;font-family:Arial,Helvetica,sans-serif">${text}</a>
  </td></tr></table>`;
}

// Plantilla base (tablas + estilos en línea para máxima compatibilidad)
function layout(preheader, titulo, cuerpoHtml) {
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#eef2f1;">
<span style="display:none;max-height:0;overflow:hidden;opacity:0;color:#eef2f1">${esc(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef2f1;padding:24px 0">
  <tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;font-family:Arial,Helvetica,sans-serif">
      <tr><td style="background:#0a7553;border-radius:16px 16px 0 0;padding:20px 28px">
        <table role="presentation" cellpadding="0" cellspacing="0"><tr>
          <td valign="middle" style="padding-right:10px">
            <img src="cid:fglogo" width="36" height="36" alt="FarmaGuinea" style="display:block;border-radius:9px">
          </td>
          <td valign="middle" style="color:#ffffff;font-size:20px;font-weight:bold;letter-spacing:.3px">Farma<span style="color:#bfe9d9">Guinea</span></td>
        </tr></table>
      </td></tr>
      <tr><td style="background:#ffffff;padding:30px 28px">
        <h1 style="font-size:20px;margin:0 0 14px;color:#0f1729">${titulo}</h1>
        <div style="font-size:15px;line-height:1.6;color:#334155">${cuerpoHtml}</div>
      </td></tr>
      <tr><td style="background:#ffffff;border-radius:0 0 16px 16px;padding:0 28px 26px">
        <hr style="border:none;border-top:1px solid #e8edf2;margin:4px 0 16px">
        <p style="font-size:12px;color:#94a3b8;margin:0;line-height:1.5">FarmaGuinea · Encuentra medicamentos en farmacias de Guinea Ecuatorial.<br>Este es un correo automático; por favor, no respondas a esta dirección.</p>
      </td></tr>
    </table>
  </td></tr>
</table>
</body></html>`;
}

async function sendMail({ to, subject, preheader, titulo, cuerpo, text }) {
  const html = layout(preheader || subject, titulo, cuerpo);
  const t = getTransport();
  if (!t || !to) { console.log('[mail] no enviado (sin config o sin destinatario):', subject); return false; }
  try {
    await t.sendMail({
      from: process.env.MAIL_FROM || process.env.SMTP_USER,
      to, subject, html,
      text: text || String(cuerpo || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
      attachments: LOGO_OK ? [{ filename: 'farmaguinea.png', path: LOGO_PATH, cid: 'fglogo' }] : [],
    });
    return true;
  } catch (e) { console.error('[mail] error:', e.message); return false; }
}

async function sendPasswordReset(user, token) {
  if (!user || !user.email || !/^[a-f0-9]{64}$/.test(token)) throw new Error('Solicitud de recuperación no válida.');
  const url = `${baseUrl()}/restablecer-contrasena#${token}`;
  const cuerpo = `
    <p>Hola ${esc(user.nombre)},</p>
    <p>Has solicitado cambiar tu contraseña. El enlace caduca en 30 minutos y solo se puede usar una vez.</p>
    ${button(url, 'Crear nueva contraseña')}
    <p>Si no has solicitado este cambio, ignora el correo. Tu contraseña no cambiará.</p>`;
  const text = `Has solicitado cambiar tu contraseña de FarmaGuinea. Abre ${url}\n\nEl enlace caduca en 30 minutos y solo se puede usar una vez. Si no has solicitado este cambio, ignora el correo.`;
  return sendMail({ to: user.email, subject: 'Recuperar contraseña · FarmaGuinea', titulo: 'Recuperar contraseña', cuerpo, text });
}

async function sendAdminLoginCode(user, code) {
  if (!user || !user.email || !/^\d{7}$/.test(String(code))) return false;
  const cuerpo = `<p>Hola ${esc(user.nombre || 'administrador')},</p>
    <p>Usa este código para completar el inicio de sesión de administrador:</p>
    <p style="font-size:30px;font-weight:700;letter-spacing:7px;text-align:center;color:#087f5b">${esc(code)}</p>
    <p>Caduca en 10 minutos. Si no has intentado iniciar sesión, ignora este mensaje y cambia tu contraseña.</p>`;
  return sendMail({ to: user.email, subject: 'Código de acceso de administrador · FarmaGuinea', preheader: 'Completa tu inicio de sesión', titulo: 'Verificación de acceso', cuerpo, text: `Tu código de acceso de administrador es ${code}. Caduca en 10 minutos. Si no has intentado iniciar sesión, ignora este mensaje y cambia tu contraseña.` });
}

// Prueba simple (script test-mail)
async function sendTest(to) {
  return sendMail({
    to, subject: 'Prueba de correo · FarmaGuinea',
    titulo: 'Todo funciona', preheader: 'Correo de prueba',
    cuerpo: '<p>Si lees esto, el envío de correos de FarmaGuinea está configurado correctamente. ✅</p>',
  });
}

// 1) A la farmacia: solicitud recibida.
async function notifyPharmacyRegistered(user, ph) {
  if (!user || !user.email) return false;
  const cuerpo = `
    <p>Hola ${esc(user.nombre)},</p>
    <p>Hemos creado la cuenta de <strong>${esc(ph && ph.name)}</strong>. Ya puedes entrar al panel y conocer cómo funciona FarmaGuinea.</p>
    <p>Para empezar a editar el stock y los servicios, sube el permiso del Ministerio de Sanidad desde tu perfil. Administración lo revisará antes de publicar tu farmacia.</p>
    ${button(baseUrl() + '/panel/perfil#permiso-sanitario', 'Subir permiso sanitario')}
    <p style="color:#64748b;font-size:13px;margin-top:18px">Si no has solicitado este registro, puedes ignorar este mensaje.</p>`;
  return sendMail({ to: user.email, subject: 'Tu cuenta de FarmaGuinea está lista', preheader: 'Entra al panel y completa el permiso sanitario', titulo: 'Cuenta creada', cuerpo });
}

// 2) Al admin: nuevo registro; la farmacia aún no se publica.
async function notifyAdminNewPharmacy(ph, user) {
  const to = process.env.ADMIN_EMAIL;
  if (!to) { console.log('[mail] ADMIN_EMAIL no configurado'); return false; }
  const cuerpo = `
    <p>Se ha creado una cuenta nueva de farmacia. El titular tiene que subir el permiso sanitario antes de que puedas aprobarla:</p>
    <table role="presentation" cellpadding="0" cellspacing="0" style="font-size:14px;line-height:1.8;margin:6px 0 2px">
      <tr><td style="color:#64748b;padding-right:12px">Farmacia</td><td style="color:#0f1729;font-weight:bold">${esc(ph.name)}</td></tr>
      <tr><td style="color:#64748b;padding-right:12px">Ciudad</td><td style="color:#0f1729">${esc(ph.city) || '—'}</td></tr>
      <tr><td style="color:#64748b;padding-right:12px">Responsable</td><td style="color:#0f1729">${esc(user.nombre)} (${esc(user.email)})</td></tr>
    </table>
    ${button(baseUrl() + '/selema', 'Ver en el panel admin')}`;
  return sendMail({ to, subject: `Nueva cuenta de farmacia: ${ph.name}`, preheader: 'Pendiente de recibir el permiso sanitario', titulo: 'Nueva cuenta de farmacia', cuerpo });
}

// 3) Al admin: ya puede revisar la autorización sanitaria.
async function notifyAdminPermitUploaded(ph, user) {
  const to = process.env.ADMIN_EMAIL;
  if (!to) { console.log('[mail] ADMIN_EMAIL no configurado'); return false; }
  const cuerpo = `
    <p><strong>${esc(ph && ph.name)}</strong> ha subido el permiso del Ministerio de Sanidad. La farmacia todavía no está publicada; revisa el documento antes de aprobarla.</p>
    <table role="presentation" cellpadding="0" cellspacing="0" style="font-size:14px;line-height:1.8;margin:6px 0 2px">
      <tr><td style="color:#64748b;padding-right:12px">Ciudad</td><td style="color:#0f1729">${esc(ph && ph.city) || '—'}</td></tr>
      <tr><td style="color:#64748b;padding-right:12px">Autorización</td><td style="color:#0f1729;font-weight:bold">${esc(ph && ph.license_number) || '—'}</td></tr>
      <tr><td style="color:#64748b;padding-right:12px">Responsable</td><td style="color:#0f1729">${esc(user && user.nombre)} (${esc(user && user.email)})</td></tr>
    </table>
    ${button(baseUrl() + '/selema', 'Revisar permiso en el panel')}`;
  return sendMail({ to, subject: `Permiso pendiente de revisión: ${ph.name}`, preheader: 'La farmacia ya adjuntó su autorización', titulo: 'Permiso sanitario recibido', cuerpo });
}

// 3) A la farmacia: aprobada.
async function notifyPharmacyApproved(user, ph) {
  if (!user || !user.email) return false;
  const cuerpo = `
    <p>Hola ${esc(user.nombre)},</p>
    <p>¡Buenas noticias! Tu farmacia <strong>${esc(ph && ph.name) || ''}</strong> ha sido <strong>aprobada y activada</strong>. Ya apareces en el buscador y puedes gestionar tu stock, servicios y horarios desde tu panel.</p>
    ${button(baseUrl() + '/panel', 'Entrar a mi panel')}`;
  return sendMail({ to: user.email, subject: 'Tu farmacia ha sido aprobada · FarmaGuinea', preheader: 'Ya puedes gestionar tu farmacia', titulo: '¡Farmacia aprobada!', cuerpo });
}

async function sendAgentInvite(to, secret) {
  const url = baseUrl() + '/agentes/activar#' + secret;
  const instructions = 'Te han invitado a gestionar el seguimiento de farmacias en FarmaGuinea. Elige tu contraseña con este enlace personal de un solo uso. Caduca en 24 horas. No lo compartas.';
  return sendMail({to, subject:'Acceso al equipo de campo de FarmaGuinea',
    titulo:'Activa tu acceso al panel de agentes',
    cuerpo: `<p>${instructions}</p>${button(esc(url),'Establecer mi contraseña')}
      <p>Después entra en <a href="${esc(baseUrl())}/agentes">FarmaGuinea / Agentes</a> con este correo.
      Si no esperabas la invitación, ignora este mensaje.</p>`,
    text: instructions + '\n' + url + '\nPanel: ' + baseUrl() + '/agentes'
  });
}

module.exports = {
  sendAgentInvite,
  configured, sendTest, sendAdminLoginCode,
  notifyPharmacyRegistered, notifyAdminNewPharmacy, notifyAdminPermitUploaded, notifyPharmacyApproved, sendPasswordReset,
};
