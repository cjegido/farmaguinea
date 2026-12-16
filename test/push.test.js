'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const webPush = require('web-push');
const { isTrustedEndpoint, normalizeSubscription, subscriptionId, isVapidConfigured, vapidConfig } = require('../src/push');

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
