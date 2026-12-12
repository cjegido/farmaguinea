'use strict';

const mysql = require('mysql2/promise');

// En cPanel / FastComet, crea la base de datos y el usuario en
// "MySQL Databases" y pon las credenciales en el archivo .env
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: Number(process.env.DB_POOL || 5),
  charset: 'utf8mb4',
  // En cPanel la conexión suele ser por socket local:
  ...(process.env.DB_SOCKET ? { socketPath: process.env.DB_SOCKET } : {}),
});

// MariaDB devuelve las columnas JSON como texto; MySQL como objeto.
// Esta ayuda normaliza a objeto/array JS en ambos casos.
function parseJSON(value, fallback) {
  if (value == null) return fallback;
  if (typeof value === 'object') return value;
  try { return JSON.parse(value); } catch (e) { return fallback; }
}

async function query(sql, params) {
  const [rows] = await pool.query(sql, params);
  return rows;
}

module.exports = { pool, query, parseJSON };
