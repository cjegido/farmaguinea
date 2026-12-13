'use strict';

// ============================================================
//  FarmaGuinea · Envío de correos (Nodemailer + SMTP de cPanel)
//  Configuración por variables de entorno (.env):
//    SMTP_HOST, SMTP_PORT, SMTP_SECURE (1/0), SMTP_USER, SMTP_PASS
//    MAIL_FROM, ADMIN_EMAIL, BASE_URL
//  Si no está configurado, las funciones no fallan: solo registran.
// ============================================================

let nodemailer = null;
try { nodemailer = require('nodemailer'); } catch (e) { /* dep no instalada aún */ }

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
      secure: process.env.SMTP_SECURE !== '0', // true para 465
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      tls: { rejectUnauthorized: process.env.SMTP_TLS_INSECURE === '1' ? false : true },
    });
  }
  return transporter;
}

function baseUrl() {
  return (process.env.BASE_URL || 'https://nodo.bayamselam.net').replace(/\/$/, '');
}

function layout(titulo, cuerpoHtml) {
  return `<!DOCTYPE html><html><body style="margin:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#0f1729">
    <div style="max-width:520px;margin:0 auto;padding:24px">
      <div style="background:#0a7553;color:#fff;border-radius:14px 14px 0 0;padding:18px 22px;font-size:20px;font-weight:bold">Farma<span style="color:#bfe9d9">Guinea</span></div>
      <div style="background:#fff;border-radius:0 0 14px 14px;padding:22px">
        <h1 style="font-size:19px;margin:0 0 12px">${titulo}</h1>
        ${cuerpoHtml}
      </div>
      <p style="color:#94a3b8;font-size:12px;text-align:center;margin:16px 0 0">FarmaGuinea · Guinea Ecuatorial</p>
    </div></body></html>`;
}

async function sendMail({ to, subject, html, text }) {
  const t = getTransport();
  if (!t || !to) { console.log('[mail] no enviado (sin config o sin destinatario):', subject); return false; }
  try {
    await t.sendMail({
      from: process.env.MAIL_FROM || process.env.SMTP_USER,
      to, subject, html,
      text: text || String(html || '').replace(/<[^>]+>/g, ' '),
    });
    return true;
  } catch (e) { console.error('[mail] error:', e.message); return false; }
}

// Aviso al admin: nueva farmacia pendiente de aprobación.
async function notifyAdminNewPharmacy(ph, user) {
  const to = process.env.ADMIN_EMAIL;
  if (!to) { console.log('[mail] ADMIN_EMAIL no configurado'); return false; }
  const cuerpo = `
    <p>Una nueva farmacia se ha registrado y está <strong>pendiente de aprobación</strong>:</p>
    <ul style="line-height:1.7">
      <li><strong>Farmacia:</strong> ${esc(ph.name)}</li>
      <li><strong>Ciudad:</strong> ${esc(ph.city) || '—'}</li>
      <li><strong>Autorización:</strong> ${esc(ph.license) || '—'}</li>
      <li><strong>Responsable:</strong> ${esc(user.nombre)} (${esc(user.email)})</li>
    </ul>
    <p style="margin-top:18px"><a href="${baseUrl()}/selema" style="background:#0a7553;color:#fff;text-decoration:none;padding:11px 18px;border-radius:9px;font-weight:bold">Revisar en el panel</a></p>`;
  return sendMail({ to, subject: `Nueva farmacia pendiente: ${ph.name}`, html: layout('Nueva farmacia pendiente', cuerpo) });
}

// Aviso a la farmacia: aprobada.
async function notifyPharmacyApproved(user, ph) {
  if (!user || !user.email) return false;
  const cuerpo = `
    <p>Hola ${esc(user.nombre)},</p>
    <p>¡Buenas noticias! Tu farmacia <strong>${esc(ph && ph.name) || ''}</strong> ha sido <strong>aprobada y activada</strong>. Ya puedes iniciar sesión y gestionar tu stock, servicios y horarios.</p>
    <p style="margin-top:18px"><a href="${baseUrl()}/acceder" style="background:#0a7553;color:#fff;text-decoration:none;padding:11px 18px;border-radius:9px;font-weight:bold">Entrar a mi panel</a></p>`;
  return sendMail({ to: user.email, subject: 'Tu farmacia ha sido aprobada', html: layout('Farmacia aprobada', cuerpo) });
}

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

module.exports = { sendMail, configured, notifyAdminNewPharmacy, notifyPharmacyApproved };
