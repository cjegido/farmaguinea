'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const webPush = require('web-push');
const {
  isTrustedEndpoint,
  normalizeSubscription,
  subscriptionId,
  isVapidConfigured,
  vapidConfig,
  notifyTest,
} = require('../src/push');

test('accepts known secure browser push endpoints only', () => {
  assert.equal(isTrustedEndpoint('https://fcm.googleapis.com/fcm/send/example'), true);
  assert.equal(isTrustedEndpoint('https://updates.push.services.mozilla.com/wpush/v2/example'), true);
  assert.equal(isTrustedEndpoint('http://fcm.googleapis.com/fcm/send/example'), false);
  assert.equal(isTrustedEndpoint('https://localhost/internal'), false);
  assert.equal(isTrustedEndpoint('https://attacker.example/push'), false);
});

test('normalizes valid push subscriptions and rejects malformed keys', () => {
  assert.deepEqual(
    normalizeSubscription({
      endpoint: 'https://fcm.googleapis.com/fcm/send/example',
      keys: { p256dh: 'abc_DEF-123', auth: 'secret_123' },
    }),
    {
      endpoint: 'https://fcm.googleapis.com/fcm/send/example',
      p256dh: 'abc_DEF-123',
      auth: 'secret_123',
    }
  );
  assert.equal(normalizeSubscription({ endpoint: 'https://fcm.googleapis.com/x', keys: { p256dh: 'x!', auth: 'a' } }), null);
});

test('subscription identity is stable for a pharmacy and endpoint pair', () => {
  assert.equal(subscriptionId('pharmacy-1', 'https://fcm.googleapis.com/x'), subscriptionId('pharmacy-1', 'https://fcm.googleapis.com/x'));
  assert.notEqual(subscriptionId('pharmacy-1', 'https://fcm.googleapis.com/x'), subscriptionId('pharmacy-2', 'https://fcm.googleapis.com/x'));
});

test('VAPID config requires all server-side credentials', () => {
  assert.throws(() => vapidConfig({}), /VAPID_PUBLIC_KEY/);
  assert.equal(isVapidConfigured({}), false);
  const keys = webPush.generateVAPIDKeys();
  const config = {
    VAPID_PUBLIC_KEY: keys.publicKey,
    VAPID_PRIVATE_KEY: keys.privateKey,
    VAPID_SUBJECT: 'mailto:admin@example.com',
  };
  assert.equal(isVapidConfigured(config), true);
  assert.deepEqual(vapidConfig(config), {
    publicKey: keys.publicKey,
    privateKey: keys.privateKey,
    subject: 'mailto:admin@example.com',
  });
  assert.throws(() => vapidConfig({
    ...config,
    VAPID_PRIVATE_KEY: 'invalid',
  }), /claves VAPID configuradas no son válidas/);
});

test('test notification sends to pharmacy followers without querying or changing inventory', async () => {
  const keys = webPush.generateVAPIDKeys();
  const oldEnv = {
    VAPID_PUBLIC_KEY: process.env.VAPID_PUBLIC_KEY,
    VAPID_PRIVATE_KEY: process.env.VAPID_PRIVATE_KEY,
    VAPID_SUBJECT: process.env.VAPID_SUBJECT,
  };
  const queries = [];
  const sentPayloads = [];
  process.env.VAPID_PUBLIC_KEY = keys.publicKey;
  process.env.VAPID_PRIVATE_KEY = keys.privateKey;
  process.env.VAPID_SUBJECT = 'mailto:admin@example.com';
  const sendNotification = async (subscription, payload) => {
    sentPayloads.push({ subscription, message: JSON.parse(payload) });
  };

  try {
    const result = await notifyTest(async (sql, params) => {
      queries.push(sql);
      if (sql.includes('FROM pharmacies')) return [{ id: 'ph_amanda', name: 'Farmacia Amanda' }];
      if (sql.includes('FROM pharmacy_push_subscriptions')) {
        return [{ id: 'sub-1', endpoint: 'https://fcm.googleapis.com/fcm/send/test', p256dh: 'key', auth: 'auth' }];
      }
      throw new Error(`Unexpected query: ${sql}`);
    }, 'ph_amanda', sendNotification);

    assert.deepEqual(result, {
      pharmacyFound: true,
      pharmacyName: 'Farmacia Amanda',
      subscriberCount: 1,
      sent: 1,
      failed: 0,
    });
    assert.equal(sentPayloads.length, 1);
    assert.equal(sentPayloads[0].message.title, 'Notificación de prueba · FarmaGuinea');
    assert.equal(sentPayloads[0].message.url, '/farmacias/ph_amanda');
    assert.ok(queries.every((sql) => !/pharmacy_stock|INSERT|UPDATE|DELETE/i.test(sql)));
  } finally {
    for (const [name, value] of Object.entries(oldEnv)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
});
