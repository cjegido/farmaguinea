'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const nodemailer = require('nodemailer');

const originalCreateTransport = nodemailer.createTransport;
const originalEnv = {
  NODE_ENV: process.env.NODE_ENV,
  BASE_URL: process.env.BASE_URL,
  SMTP_HOST: process.env.SMTP_HOST,
  SMTP_USER: process.env.SMTP_USER,
  SMTP_PASS: process.env.SMTP_PASS,
};
let sentMessage;

process.env.NODE_ENV = 'production';
process.env.BASE_URL = 'https://old.example.test';
process.env.SMTP_HOST = 'smtp.example.test';
process.env.SMTP_USER = 'mail@example.test';
process.env.SMTP_PASS = 'test-password';
nodemailer.createTransport = () => ({
  sendMail: async (message) => {
    sentMessage = message;
  },
});

const mail = require('../src/mail');

test.after(() => {
  nodemailer.createTransport = originalCreateTransport;
  for (const [key, value] of Object.entries(originalEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

test('pharmacy approval email uses the canonical production URL', async () => {
  await mail.notifyPharmacyApproved(
    { email: 'pharmacy@example.test', nombre: 'Farmacia Demo' },
    { name: 'Farmacia Demo' },
  );

  assert.match(sentMessage.html, /href="https:\/\/farmaguinea\.com\/acceder"/);
  assert.doesNotMatch(sentMessage.html, /old\.example\.test/);
});

test('password recovery email uses a canonical link without exposing the token to the server URL', async () => {
  const token = 'a'.repeat(64);
  await mail.sendPasswordReset({ email: 'user@example.test', nombre: '<Prueba>' }, token);
  assert.match(sentMessage.html, new RegExp(`https://farmaguinea\\.com/restablecer-contrasena#${token}`));
  assert.match(sentMessage.text, new RegExp(`#${token}`));
  assert.match(sentMessage.html, /&lt;Prueba&gt;/);
  assert.doesNotMatch(sentMessage.html, /old\.example\.test/);
});
