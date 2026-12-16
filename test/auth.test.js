'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  normalizePhone,
  findUserByPhone,
  findUserByIdentifier,
  phoneExists,
} = require('../src/auth');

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
