'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  normalizePhone,
  findUserByPhone,
  findUserByIdentifier,
  phoneExists,
  loadCurrentUser,
} = require('../src/auth');
const { pool } = require('../src/db');
const {
  validPassword, createRequestLimiter, requestPasswordReset, resetPassword,
} = require('../src/password-recovery');
const crypto = require('node:crypto');

test('normalizes local and international phone formats for login', () => {
  assert.equal(normalizePhone('555 123 456'), '+240555123456');
  assert.equal(normalizePhone('0 555 123 456'), '+240555123456');
  assert.equal(normalizePhone('+240 555 123 456'), '+240555123456');
  assert.equal(normalizePhone('00240 555 123 456'), '+240555123456');
  assert.equal(normalizePhone('+34 612 345 678'), '+34612345678');
  assert.equal(normalizePhone('123'), null);
  assert.equal(normalizePhone('555 123 ABC'), null);
  assert.equal(normalizePhone('+0000000'), null);
});

test('finds an account by phone regardless of stored formatting', async () => {
  const calls = [];
  const queryFn = async (sql, params) => {
    calls.push({ sql, params });
    if (sql.includes('SELECT id, telefono')) return [{ id: 8, telefono: '+240 555 123 456' }];
    if (sql.includes('SELECT * FROM pharmacy_users WHERE id')) {
      return [{ id: 8, email: 'farmacia@example.com', password_hash: 'hash' }];
    }
    throw new Error(`Unexpected query: ${sql}`);
  };

  const user = await findUserByPhone('0 555 123 456', queryFn);
  assert.equal(user.id, 8);
  assert.equal(user.email, 'farmacia@example.com');
  assert.equal(calls.length, 2);
});

test('does not resolve an ambiguous phone shared by multiple accounts', async () => {
  let userLookup = false;
  const queryFn = async (sql) => {
    if (sql.includes('SELECT id, telefono')) {
      return [
        { id: 8, telefono: '+240 555 123 456' },
        { id: 9, telefono: '0555 123 456' },
      ];
    }
    userLookup = true;
    return [];
  };

  assert.equal(await findUserByPhone('+240555123456', queryFn), null);
  assert.equal(userLookup, false);
});

test('checks phone uniqueness while allowing the current account to keep its number', async () => {
  const queryFn = async () => [
    { id: 8, telefono: '+240 555 123 456' },
    { id: 9, telefono: null },
  ];

  assert.equal(await phoneExists('555123456', null, queryFn), true);
  assert.equal(await phoneExists('555123456', 8, queryFn), false);
});

test('accepts email or phone as the account identifier', async () => {
  const calls = [];
  const queryFn = async (sql, params) => {
    calls.push({ sql, params });
    if (sql.includes('WHERE email')) return [{ id: 3, email: 'owner@example.com' }];
    if (sql.includes('SELECT id, telefono')) return [{ id: 8, telefono: '+240555123456' }];
    if (sql.includes('WHERE id')) return [{ id: 8, email: 'owner@example.com' }];
    throw new Error(`Unexpected query: ${sql}`);
  };

  const byEmail = await findUserByIdentifier('OWNER@example.com', queryFn);
  const byPhone = await findUserByIdentifier('+240 555 123 456', queryFn);
  assert.equal(byEmail.id, 3);
  assert.equal(byPhone.id, 8);
});

test('password recovery requires a bounded password and limits requests without exposing addresses', () => {
  assert.equal(validPassword('abcdefgh'), true);
  assert.equal(validPassword('1234567'), false);
  assert.equal(validPassword('😀😀😀😀'), false);
  assert.equal(validPassword('é'.repeat(37)), false);
  let time = 0;
  const allow = createRequestLimiter({ now: () => time, windowMs: 1000 });
  assert.equal(allow('ip1', 'user@example.test'), true);
  assert.equal(allow('ip2', 'user@example.test'), true);
  assert.equal(allow('ip3', 'user@example.test'), true);
  assert.equal(allow('ip4', 'user@example.test'), false);
  time = 1001;
  assert.equal(allow('ip4', 'user@example.test'), true);
});

test('recovery stores only a token hash and deletes it when email delivery fails', async () => {
  const calls = [];
  let deliveredToken;
  const fakePool = {
    async query(sql, params) {
      calls.push({ sql, params });
      if (sql.startsWith('SELECT id, email')) return [[{ id: 8, nombre: 'Prueba', email: 'user@example.test', session_version: 2 }]];
      return [[]];
    },
  };
  await requestPasswordReset('user@example.test', fakePool, async (user, token) => {
    deliveredToken = token;
    return false;
  });
  const inserted = calls.find((call) => call.sql.includes('INSERT INTO password_reset_tokens'));
  const expectedHash = crypto.createHash('sha256').update(deliveredToken).digest('hex');
  assert.match(deliveredToken, /^[a-f0-9]{64}$/);
  assert.equal(inserted.params[0], expectedHash);
  assert.notEqual(inserted.params[0], deliveredToken);
  assert.equal(inserted.params[2], 2);
  assert.ok(calls.some((call) => call.sql.includes('WHERE token_hash = ?') && call.params[0] === expectedHash));
});

test('unknown recovery addresses do not generate or send a token', async () => {
  let sent = false;
  await requestPasswordReset('unknown@example.test', { query: async () => [[]] }, async () => { sent = true; });
  assert.equal(sent, false);
});

test('a delivery error removes the token and is reported to the caller', async () => {
  const calls = [];
  const fakePool = {
    async query(sql) {
      calls.push(sql);
      if (sql.startsWith('SELECT id, email')) return [[{ id: 8, nombre: 'Prueba', email: 'user@example.test', session_version: 0 }]];
      return [[]];
    },
  };
  await assert.rejects(requestPasswordReset('user@example.test', fakePool, async () => {
    throw new Error('SMTP failed');
  }), /SMTP failed/);
  assert.ok(calls.some((sql) => sql.includes('WHERE token_hash = ?')));
});

test('reset consumes the token atomically and invalid or expired links cannot update a password', async () => {
  const token = 'a'.repeat(64);
  const calls = [];
  let valid = true;
  const conn = {
    async beginTransaction() { calls.push('BEGIN'); },
    async query(sql, params) {
      calls.push(sql);
      if (sql.startsWith('SELECT u.id')) return [valid ? [{ id: 8, rol: 'admin' }] : []];
      if (sql.startsWith('UPDATE pharmacy_users')) {
        assert.notEqual(params[0], 'new-password');
        return [{ affectedRows: 1 }];
      }
      if (sql.startsWith('DELETE FROM password_reset_tokens')) { valid = false; return [{ affectedRows: 1 }]; }
      throw new Error(`Unexpected query: ${sql}`);
    },
    async commit() { calls.push('COMMIT'); },
    async rollback() { calls.push('ROLLBACK'); },
    release() { calls.push('RELEASE'); },
  };
  const fakePool = {
    async query() { return [valid ? [{ user_id: 8 }] : []]; },
    async getConnection() { return conn; },
  };
  assert.equal(await resetPassword(token, 'new-password', fakePool), 'admin');
  assert.ok(calls.some((sql) => sql.includes('session_version = session_version + 1')));
  assert.ok(calls.includes('COMMIT'));
  assert.equal(await resetPassword(token, 'another-password', fakePool), null);
  assert.equal(await resetPassword('invalid', 'another-password', fakePool), null);
});

test('a session issued before a password reset no longer authenticates', async () => {
  const original = pool.query;
  pool.query = async () => [[{ id: 8, estado: 'activa', session_version: 1, password_hash: 'secret' }]];
  try {
    const middleware = loadCurrentUser();
    const oldRequest = { session: { userId: 8, authVersion: 0 } };
    const oldResponse = { locals: {} };
    await middleware(oldRequest, oldResponse, () => {});
    assert.equal(oldRequest.currentUser, null);
    assert.equal(oldRequest.session.userId, null);
    const newRequest = { session: { userId: 8, authVersion: 1 } };
    const newResponse = { locals: {} };
    await middleware(newRequest, newResponse, () => {});
    assert.equal(newRequest.currentUser.id, 8);
    assert.equal(newResponse.locals.currentUser.password_hash, undefined);
    pool.query = async () => [[{ id: 8, estado: 'activa', session_version: 0, password_hash: 'secret' }]];
    const legacyRequest = { session: { userId: 8 } };
    await middleware(legacyRequest, { locals: {} }, () => {});
    assert.equal(legacyRequest.currentUser.id, 8);
  } finally { pool.query = original; }
});
