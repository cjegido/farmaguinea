'use strict';

const crypto = require('crypto');
const auth = require('./auth');

const TOKEN_PATTERN = /^[a-f0-9]{64}$/;
const TOKEN_MINUTES = 30;

function tokenHash(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function validPassword(password) {
  return typeof password === 'string' && Array.from(password).length >= 8 && Buffer.byteLength(password, 'utf8') <= 72;
}

function createRequestLimiter({ now = Date.now, windowMs = 15 * 60 * 1000, maxEntries = 10000, maxPerIp = 10, maxPerEmail = 3 } = {}) {
  const entries = new Map();
  return (ip, email) => {
    const time = now();
    for (const [key, record] of entries) if (record.until <= time) entries.delete(key);
    const emailKey = tokenHash(email);
    const keys = [`ip:${ip}`, `email:${emailKey}`];
    if (keys.some((key) => !entries.has(key)) && entries.size + 2 > maxEntries) return false;
    if (keys.some((key, index) => {
      const record = entries.get(key);
      return record && record.count >= (index === 0 ? maxPerIp : maxPerEmail);
    })) return false;
    for (const key of keys) {
      const record = entries.get(key) || { count: 0, until: time + windowMs };
      record.count += 1;
      entries.set(key, record);
    }
    return true;
  };
}

async function requestPasswordReset(email, pool, sendReset) {
  const [users] = await pool.query(
    "SELECT id, email, nombre, session_version FROM pharmacy_users WHERE email = ? AND estado NOT IN ('suspendida', 'rechazada') LIMIT 1",
    [email]
  );
  if (!users.length) return;
  const user = users[0];
  const token = crypto.randomBytes(32).toString('hex');
  const hash = tokenHash(token);
  await pool.query('DELETE FROM password_reset_tokens WHERE user_id = ? AND expires_at <= UTC_TIMESTAMP()', [user.id]);
  await pool.query(
    `INSERT INTO password_reset_tokens (token_hash, user_id, session_version, expires_at)
     VALUES (?, ?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL ${TOKEN_MINUTES} MINUTE))`,
    [hash, user.id, user.session_version]
  );
  let sent;
  try {
    sent = await sendReset(user, token);
  } catch (error) {
    await pool.query('DELETE FROM password_reset_tokens WHERE token_hash = ?', [hash]);
    throw error;
  }
  if (!sent) {
    await pool.query('DELETE FROM password_reset_tokens WHERE token_hash = ?', [hash]);
    console.error('[password-recovery] No se pudo enviar el correo de recuperación.');
  }
}

async function resetPassword(token, password, pool) {
  if (!validPassword(password)) throw new TypeError('La contraseña no es válida.');
  if (typeof token !== 'string' || !TOKEN_PATTERN.test(token)) return null;
  const hash = tokenHash(token);
  const [candidates] = await pool.query(
    `SELECT t.user_id FROM password_reset_tokens t JOIN pharmacy_users u ON u.id = t.user_id
     WHERE t.token_hash = ? AND t.expires_at > UTC_TIMESTAMP()
       AND t.session_version = u.session_version AND u.estado NOT IN ('suspendida', 'rechazada')`,
    [hash]
  );
  if (!candidates.length) return null;
  const passwordHash = await auth.hashPassword(password);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [users] = await conn.query(
      `SELECT u.id, u.rol FROM pharmacy_users u JOIN password_reset_tokens t ON t.user_id = u.id
       WHERE t.token_hash = ? AND t.expires_at > UTC_TIMESTAMP()
         AND t.session_version = u.session_version AND u.estado NOT IN ('suspendida', 'rechazada') FOR UPDATE`,
      [hash]
    );
    if (!users.length) {
      await conn.rollback();
      return null;
    }
    await conn.query(
      'UPDATE pharmacy_users SET password_hash = ?, must_change_password = 0, session_version = session_version + 1 WHERE id = ?',
      [passwordHash, users[0].id]
    );
    await conn.query('DELETE FROM password_reset_tokens WHERE user_id = ?', [users[0].id]);
    await conn.commit();
    return users[0].rol;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

module.exports = { TOKEN_MINUTES, validPassword, createRequestLimiter, requestPasswordReset, resetPassword };
