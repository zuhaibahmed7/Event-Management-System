import mysql from 'mysql2/promise';
import { getEnvConfig } from './env.js';

let pool = null;

/**
 * Returns whether the backend is configured to use MySQL instead of memory store.
 * @returns {boolean} True when DB_DRIVER is set to mysql.
 */
export function isMysqlEnabled() {
  return getEnvConfig().dbDriver === 'mysql';
}

/**
 * Lazily creates and returns the shared MySQL connection pool.
 * @returns {import('mysql2/promise').Pool} Configured MySQL pool instance.
 */
export function getMysqlPool() {
  if (pool) {
    return pool;
  }
  const env = getEnvConfig();
  pool = mysql.createPool({
    host: env.dbHost,
    port: env.dbPort,
    user: env.dbUser,
    password: env.dbPassword,
    database: env.dbName,
    waitForConnections: true,
    connectionLimit: 10,
    namedPlaceholders: false,
    timezone: 'Z',
  });
  return pool;
}

/**
 * Executes a parameterized SQL query using ? placeholders to prevent SQL injection.
 * @param {string} sql - Parameterized SQL statement.
 * @param {Array} [params=[]] - Bound parameter values.
 * @returns {Promise<Array>} Query result rows or metadata.
 */
export async function executeQuery(sql, params = []) {
  const activePool = getMysqlPool();
  const [rows] = await activePool.execute(sql, params);
  return rows;
}

/**
 * Runs a callback inside a MySQL transaction with automatic commit/rollback.
 * @param {Function} work - Async callback receiving a dedicated connection.
 * @returns {Promise<*>} Result returned by the callback.
 */
export async function withMysqlTransaction(work) {
  const activePool = getMysqlPool();
  const connection = await activePool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

/**
 * Closes the MySQL pool cleanly during shutdown or tests.
 * @returns {Promise<void>} Resolves once pool is closed.
 */
export async function closeMysqlPool() {
  if (pool) {
    await pool.end();
    pool = null;
  }
}
