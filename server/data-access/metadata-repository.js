import { executeQuery, isMysqlEnabled } from '../config/database.js';
import { cloneRecord, getMemoryState } from './memory-store.js';

/**
 * Lists all venues or only active venues.
 * @param {boolean} [activeOnly=false] - Filter for active venues.
 * @returns {Promise<Array<object>>} Venue records.
 */
export async function listVenues(activeOnly = false) {
  if (isMysqlEnabled()) {
    const sql = activeOnly
      ? "SELECT id, name, location, capacity, status FROM venues WHERE status = 'ACTIVE' ORDER BY name ASC"
      : 'SELECT id, name, location, capacity, status FROM venues ORDER BY name ASC';
    const rows = await executeQuery(sql);
    return rows.map((r) => ({ ...r, active: r.status === 'ACTIVE' }));
  }
  const venues = getMemoryState().venues;
  return venues.filter((v) => !activeOnly || v.active).map(cloneRecord);
}

/**
 * Finds a venue by primary key ID.
 * @param {number|string} venueId - Venue ID.
 * @returns {Promise<object|null>} Venue record or null.
 */
export async function findVenueById(venueId) {
  const numericId = Number(venueId);
  if (isMysqlEnabled()) {
    const rows = await executeQuery('SELECT id, name, location, capacity, status FROM venues WHERE id = ? LIMIT 1', [numericId]);
    return rows[0] ? { ...rows[0], active: rows[0].status === 'ACTIVE' } : null;
  }
  const venue = getMemoryState().venues.find((v) => v.id === numericId);
  return cloneRecord(venue || null);
}

/**
 * Creates or updates a venue record.
 * @param {object} payload - Venue properties (id optional for create).
 * @returns {Promise<object>} Saved venue record.
 */
export async function saveVenueRecord(payload) {
  if (isMysqlEnabled()) {
    if (payload.id) {
      await executeQuery('UPDATE venues SET name = ?, location = ?, capacity = ? WHERE id = ?', [
        payload.name,
        payload.location,
        payload.capacity,
        Number(payload.id),
      ]);
      return findVenueById(payload.id);
    }
    const res = await executeQuery('INSERT INTO venues (name, location, capacity, status) VALUES (?, ?, ?, ?)', [
      payload.name,
      payload.location,
      payload.capacity,
      'ACTIVE',
    ]);
    return findVenueById(res.insertId);
  }
  const state = getMemoryState();
  if (payload.id) {
    const idx = state.venues.findIndex((v) => v.id === Number(payload.id));
    if (idx !== -1) {
      state.venues[idx] = { ...state.venues[idx], ...payload, id: Number(payload.id) };
      return cloneRecord(state.venues[idx]);
    }
  }
  const created = { id: state.nextIds.venues++, ...payload, active: true };
  state.venues.push(created);
  return cloneRecord(created);
}

/**
 * Lists all categories or only active categories.
 * @param {boolean} [activeOnly=false] - Filter for active categories.
 * @returns {Promise<Array<object>>} Category records.
 */
export async function listCategories(activeOnly = false) {
  if (isMysqlEnabled()) {
    const sql = activeOnly
      ? "SELECT id, name, description, status FROM categories WHERE status = 'ACTIVE' ORDER BY name ASC"
      : 'SELECT id, name, description, status FROM categories ORDER BY name ASC';
    const rows = await executeQuery(sql);
    return rows.map((r) => ({ ...r, active: r.status === 'ACTIVE' }));
  }
  const cats = getMemoryState().categories;
  return cats.filter((c) => !activeOnly || c.active).map(cloneRecord);
}

/**
 * Finds a category by ID.
 * @param {number|string} categoryId - Category ID.
 * @returns {Promise<object|null>} Category record or null.
 */
export async function findCategoryById(categoryId) {
  const numericId = Number(categoryId);
  if (isMysqlEnabled()) {
    const rows = await executeQuery('SELECT id, name, description, status FROM categories WHERE id = ? LIMIT 1', [numericId]);
    return rows[0] ? { ...rows[0], active: rows[0].status === 'ACTIVE' } : null;
  }
  const cat = getMemoryState().categories.find((c) => c.id === numericId);
  return cloneRecord(cat || null);
}

/**
 * Appends an immutable entry to the audit log.
 * @param {object} entry - Audit log payload.
 * @returns {Promise<object>} Stored audit entry.
 */
export async function appendAuditEntry(entry) {
  if (isMysqlEnabled()) {
    const res = await executeQuery(
      'INSERT INTO audit_log (admin_id, action, target_type, target_id, details) VALUES (?, ?, ?, ?, ?)',
      [entry.actorId, entry.action, entry.targetType, entry.targetId, entry.details]
    );
    return { id: res.insertId, ...entry, createdAt: new Date().toISOString() };
  }
  const state = getMemoryState();
  const created = { id: state.nextIds.auditLog++, ...entry, createdAt: new Date().toISOString() };
  state.auditLog.unshift(created);
  return cloneRecord(created);
}

/**
 * Lists audit log entries ordered newest-first.
 * @returns {Promise<Array<object>>} Audit log records.
 */
export async function listAuditEntries() {
  if (isMysqlEnabled()) {
    const rows = await executeQuery(
      'SELECT id, admin_id AS actorId, action, target_type AS targetType, target_id AS targetId, details, created_at AS createdAt FROM audit_log ORDER BY created_at DESC'
    );
    return rows;
  }
  return getMemoryState().auditLog.map(cloneRecord);
}

/**
 * Inserts a user notification record.
 * @param {object} notif - Notification fields.
 * @returns {Promise<object>} Stored notification.
 */
export async function insertNotification(notif) {
  if (isMysqlEnabled()) {
    const res = await executeQuery(
      'INSERT INTO notifications (recipient_id, type, message, related_event_id, is_read) VALUES (?, ?, ?, ?, 0)',
      [notif.recipientId, notif.type, notif.message, notif.relatedEventId ?? null]
    );
    return { id: res.insertId, ...notif, isRead: false, createdAt: new Date().toISOString() };
  }
  const state = getMemoryState();
  const created = {
    id: state.nextIds.notifications++,
    ...notif,
    isRead: false,
    createdAt: new Date().toISOString(),
  };
  state.notifications.unshift(created);
  return cloneRecord(created);
}

/**
 * Lists notifications for a specific recipient user.
 * @param {number|string} userId - Recipient user ID.
 * @returns {Promise<Array<object>>} User notifications.
 */
export async function listNotificationsForUser(userId) {
  const numericId = Number(userId);
  if (isMysqlEnabled()) {
    return executeQuery(
      'SELECT id, recipient_id AS recipientId, type, message, related_event_id AS relatedEventId, is_read AS isRead, created_at AS createdAt FROM notifications WHERE recipient_id = ? ORDER BY created_at DESC',
      [numericId]
    );
  }
  return getMemoryState()
    .notifications.filter((n) => n.recipientId === numericId)
    .map(cloneRecord);
}
