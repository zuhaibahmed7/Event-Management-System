import { executeQuery, isMysqlEnabled } from '../config/database.js';
import { USER_ROLES, USER_STATUS } from '../config/constants.js';
import { cloneRecord, getMemoryState } from './memory-store.js';

function mapMysqlUserRow(row) {
  if (!row) {
    return null;
  }
  const role = String(row.role || '').toLowerCase();
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    role,
    status: row.status,
    organization: row.organization,
    department: row.organization,
    active: row.status === USER_STATUS.ACTIVE || row.status === USER_STATUS.PENDING_APPROVAL,
    organizerApproved: role !== USER_ROLES.ORGANIZER || row.status === USER_STATUS.ACTIVE,
    failedLoginCount: row.failed_login_count,
    lockedUntil: row.locked_until,
    createdAt: row.created_at,
  };
}

/**
 * Finds a user record by email (case-insensitive).
 * @param {string} email - Normalized email address.
 * @returns {Promise<object|null>} Matching user or null.
 */
export async function findUserByEmail(email) {
  const normalized = email.trim().toLowerCase();
  if (isMysqlEnabled()) {
    const rows = await executeQuery(
      'SELECT id, name, email, password_hash, role, status, organization, failed_login_count, locked_until, created_at FROM users WHERE LOWER(email) = ? LIMIT 1',
      [normalized]
    );
    return mapMysqlUserRow(rows[0]);
  }
  const user = getMemoryState().users.find((u) => u.email.toLowerCase() === normalized);
  return cloneRecord(user || null);
}

/**
 * Finds a user record by primary key id.
 * @param {number|string} id - User ID.
 * @returns {Promise<object|null>} Matching user or null.
 */
export async function findUserById(id) {
  const numericId = Number(id);
  if (isMysqlEnabled()) {
    const rows = await executeQuery(
      'SELECT id, name, email, password_hash, role, status, organization, failed_login_count, locked_until, created_at FROM users WHERE id = ? LIMIT 1',
      [numericId]
    );
    return mapMysqlUserRow(rows[0]);
  }
  const user = getMemoryState().users.find((u) => u.id === numericId);
  return cloneRecord(user || null);
}

/**
 * Lists all users ordered by creation timestamp descending.
 * @returns {Promise<Array<object>>} User records.
 */
export async function listAllUsers() {
  if (isMysqlEnabled()) {
    const rows = await executeQuery(
      'SELECT id, name, email, password_hash, role, status, organization, failed_login_count, locked_until, created_at FROM users ORDER BY created_at DESC'
    );
    return rows.map(mapMysqlUserRow);
  }
  return getMemoryState().users.map(cloneRecord);
}

/**
 * Persists a new user record using parameterized SQL or memory store.
 * @param {object} data - Validated user fields including passwordHash.
 * @returns {Promise<object>} Newly created user record.
 */
export async function insertUser(data) {
  if (isMysqlEnabled()) {
    const result = await executeQuery(
      'INSERT INTO users (name, email, password_hash, role, status, organization) VALUES (?, ?, ?, ?, ?, ?)',
      [data.name, data.email, data.passwordHash, data.role.toUpperCase(), data.status, data.organization]
    );
    return findUserById(result.insertId);
  }
  const state = getMemoryState();
  const user = {
    id: state.nextIds.users++,
    name: data.name,
    email: data.email,
    passwordHash: data.passwordHash,
    role: data.role,
    status: data.status,
    organization: data.organization,
    department: data.department || data.organization,
    active: data.status !== USER_STATUS.DEACTIVATED,
    organizerApproved: data.role !== USER_ROLES.ORGANIZER || data.status === USER_STATUS.ACTIVE,
    failedLoginCount: 0,
    lockedUntil: null,
    createdAt: new Date().toISOString(),
  };
  state.users.push(user);
  return cloneRecord(user);
}

/**
 * Updates user profile fields or status by ID.
 * @param {number|string} userId - Target user ID.
 * @param {object} patch - Fields to update.
 * @returns {Promise<object|null>} Updated user record or null.
 */
export async function updateUserById(userId, patch) {
  const numericId = Number(userId);
  if (isMysqlEnabled()) {
    await executeQuery(
      'UPDATE users SET name = COALESCE(?, name), organization = COALESCE(?, organization), status = COALESCE(?, status) WHERE id = ?',
      [patch.name ?? null, patch.organization ?? null, patch.status ?? null, numericId]
    );
    return findUserById(numericId);
  }
  const state = getMemoryState();
  const idx = state.users.findIndex((u) => u.id === numericId);
  if (idx === -1) {
    return null;
  }
  const updated = { ...state.users[idx], ...patch };
  updated.active = updated.status !== USER_STATUS.DEACTIVATED;
  updated.organizerApproved = updated.role !== USER_ROLES.ORGANIZER || updated.status === USER_STATUS.ACTIVE;
  state.users[idx] = updated;
  return cloneRecord(updated);
}
