'use strict';

const crypto = require('crypto');
const webPush = require('web-push');

const PUSH_HOSTS = [
  'fcm.googleapis.com',
  'updates.push.services.mozilla.com',
  'push.services.mozilla.com',
  'web.push.apple.com',
  'notify.windows.com',
];

function isTrustedEndpoint(value) {
  if (typeof value !== 'string' || value.length > 2048) return false;
  let url;
  try { url = new URL(value); } catch (error) { return false; }
  if (url.protocol !== 'https:' || url.username || url.password || (url.port && url.port !== '443')) return false;
  const host = url.hostname.toLowerCase();
  return PUSH_HOSTS.some((domain) => host === domain || host.endsWith(`.${domain}`));
}

function normalizeSubscription(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const endpoint = value.endpoint;
  const keys = value.keys;
  if (!isTrustedEndpoint(endpoint) || !keys || typeof keys !== 'object') return null;
  if (typeof keys.p256dh !== 'string' || typeof keys.auth !== 'string') return null;
  if (keys.p256dh.length > 255 || keys.auth.length > 255) return null;
  if (!/^[A-Za-z0-9_-]+={0,2}$/.test(keys.p256dh) || !/^[A-Za-z0-9_-]+={0,2}$/.test(keys.auth)) return null;
  return { endpoint, p256dh: keys.p256dh, auth: keys.auth };
}

function subscriptionId(pharmacyId, endpoint) {
  return crypto.createHash('sha256').update(`${pharmacyId}\n${endpoint}`).digest('hex');
}

function isVapidConfigured(env = process.env) {
  return Boolean(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY && env.VAPID_SUBJECT);
}

function vapidConfig(env = process.env) {
  const publicKey = env.VAPID_PUBLIC_KEY;
  const privateKey = env.VAPID_PRIVATE_KEY;
  const subject = env.VAPID_SUBJECT;
  if (!isVapidConfigured(env)) {
    throw new Error('VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY y VAPID_SUBJECT deben configurarse.');
  }
  try {
    webPush.setVapidDetails(subject, publicKey, privateKey);
  } catch (error) {
    const invalid = new Error('Las claves VAPID configuradas no son válidas.');
    invalid.code = 'VAPID_INVALID';
    throw invalid;
  }
  return { publicKey, privateKey, subject };
}

async function notifyNewMedicine(query, pharmacyId, medicineId) {
  const subscriptions = await query(
    'SELECT id, endpoint, p256dh, auth FROM pharmacy_push_subscriptions WHERE pharmacy_id = ?',
    [pharmacyId]
  );
  if (!subscriptions.length) return;

  vapidConfig();
  const rows = await query(
    `SELECT p.name AS pharmacy_name, m.nombre_comercial
     FROM pharmacies p CROSS JOIN medications m
     WHERE p.id = ? AND m.id = ?`,
    [pharmacyId, medicineId]
  );
  if (!rows.length) return;

  const payload = JSON.stringify({
    title: `${rows[0].pharmacy_name} añadió un medicamento`,
    body: rows[0].nombre_comercial,
    url: `/medicamentos/${encodeURIComponent(medicineId)}`,
  });

  return sendToSubscriptions(query, subscriptions, payload);
}

async function notifyTest(query, pharmacyId, sendNotification = webPush.sendNotification) {
  const pharmacies = await query('SELECT id, name FROM pharmacies WHERE id = ?', [pharmacyId]);
  if (!pharmacies.length) {
    return { pharmacyFound: false, pharmacyName: null, subscriberCount: 0, sent: 0, failed: 0 };
  }
  const subscriptions = await query(
    'SELECT id, endpoint, p256dh, auth FROM pharmacy_push_subscriptions WHERE pharmacy_id = ?',
    [pharmacyId]
  );
  if (!subscriptions.length) {
    return { pharmacyFound: true, pharmacyName: pharmacies[0].name, subscriberCount: 0, sent: 0, failed: 0 };
  }

  vapidConfig();
  const payload = JSON.stringify({
    title: 'Notificación de prueba · FarmaGuinea',
    body: `Aviso de prueba para ${pharmacies[0].name}. Si lo recibes, las notificaciones funcionan.`,
    url: `/farmacias/${encodeURIComponent(pharmacyId)}`,
  });
  const delivery = await sendToSubscriptions(query, subscriptions, payload, sendNotification);
  return {
    pharmacyFound: true,
    pharmacyName: pharmacies[0].name,
    subscriberCount: subscriptions.length,
    ...delivery,
  };
}

async function sendToSubscriptions(query, subscriptions, payload, sendNotification = webPush.sendNotification) {
  const deliveries = await Promise.all(subscriptions.map(async (subscription) => {
    try {
      await sendNotification({
        endpoint: subscription.endpoint,
        keys: { p256dh: subscription.p256dh, auth: subscription.auth },
      }, payload);
      return true;
    } catch (error) {
      const statusCode = Number(error.statusCode);
      if (statusCode === 404 || statusCode === 410) {
        await query('DELETE FROM pharmacy_push_subscriptions WHERE id = ?', [subscription.id]);
        console.info('Removed expired pharmacy push subscription', { subscriptionId: subscription.id, statusCode });
      }
      console.error('Pharmacy push delivery failed', {
        subscriptionId: subscription.id,
        statusCode: Number.isFinite(statusCode) ? statusCode : null,
        message: error.message,
      });
      return false;
    }
  }));
  const sent = deliveries.filter(Boolean).length;
  return { sent, failed: deliveries.length - sent };
}

module.exports = {
  isTrustedEndpoint,
  normalizeSubscription,
  subscriptionId,
  isVapidConfigured,
  vapidConfig,
  notifyNewMedicine,
  notifyTest,
};
