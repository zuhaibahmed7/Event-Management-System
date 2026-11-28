import { executeQuery, isMysqlEnabled } from '../config/database.js';
import { EVENT_STATUS } from '../config/constants.js';
import { cloneRecord, getMemoryState } from './memory-store.js';

function toMysqlStatus(status) {
  return String(status || EVENT_STATUS.DRAFT).toUpperCase();
}

function fromMysqlStatus(status) {
  const map = {
    DRAFT: EVENT_STATUS.DRAFT,
    PUBLISHED: EVENT_STATUS.PUBLISHED,
    CANCELLED: EVENT_STATUS.CANCELLED,
    COMPLETED: EVENT_STATUS.COMPLETED,
  };
  return map[status] || EVENT_STATUS.DRAFT;
}

function mapMysqlEventRow(row) {
  if (!row) {
    return null;
  }
  return {
    id: row.id,
    organizerId: row.organizer_id,
    venueId: row.venue_id,
    categoryId: row.category_id,
    title: row.title,
    description: row.description,
    date: row.event_date instanceof Date ? row.event_date.toISOString().slice(0, 10) : String(row.event_date),
    startTime: String(row.start_time).slice(0, 5),
    endTime: String(row.end_time).slice(0, 5),
    seatLimit: Number(row.seat_limit),
    registrationDeadline: row.registration_deadline,
    approvalRequired: Boolean(row.approval_required),
    status: fromMysqlStatus(row.status),
    cancelReason: row.cancel_reason || null,
    createdAt: row.created_at,
  };
}

/**
 * Fetches all events from the backing store.
 * @returns {Promise<Array<object>>} Array of raw event records.
 */
export async function listEvents() {
  if (isMysqlEnabled()) {
    const rows = await executeQuery(
      'SELECT id, organizer_id, venue_id, category_id, title, description, event_date, start_time, end_time, seat_limit, registration_deadline, approval_required, status, cancel_reason, created_at FROM events ORDER BY event_date ASC, start_time ASC'
    );
    return rows.map(mapMysqlEventRow);
  }
  return getMemoryState().events.map(cloneRecord);
}

/**
 * Fetches a single event by ID.
 * @param {number|string} eventId - Event primary key.
 * @returns {Promise<object|null>} Matching event or null.
 */
export async function findEventById(eventId) {
  const numericId = Number(eventId);
  if (isMysqlEnabled()) {
    const rows = await executeQuery(
      'SELECT id, organizer_id, venue_id, category_id, title, description, event_date, start_time, end_time, seat_limit, registration_deadline, approval_required, status, cancel_reason, created_at FROM events WHERE id = ? LIMIT 1',
      [numericId]
    );
    return mapMysqlEventRow(rows[0]);
  }
  const ev = getMemoryState().events.find((item) => item.id === numericId);
  return cloneRecord(ev || null);
}

/**
 * Inserts a new event record.
 * @param {object} payload - Validated event fields.
 * @returns {Promise<object>} Newly persisted event.
 */
export async function insertEvent(payload) {
  if (isMysqlEnabled()) {
    const result = await executeQuery(
      `INSERT INTO events (organizer_id, venue_id, category_id, title, description, event_date, start_time, end_time, seat_limit, registration_deadline, approval_required, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        payload.organizerId,
        payload.venueId,
        payload.categoryId,
        payload.title,
        payload.description,
        payload.date,
        `${payload.startTime}:00`,
        `${payload.endTime}:00`,
        payload.seatLimit,
        payload.registrationDeadline.replace('T', ' ').slice(0, 19),
        payload.approvalRequired ? 1 : 0,
        toMysqlStatus(payload.status),
      ]
    );
    return findEventById(result.insertId);
  }
  const state = getMemoryState();
  const created = { ...payload, id: state.nextIds.events++, createdAt: new Date().toISOString() };
  state.events.unshift(created);
  return cloneRecord(created);
}

/**
 * Updates an existing event record by ID.
 * @param {number|string} eventId - Target event ID.
 * @param {object} patch - Fields to overwrite.
 * @returns {Promise<object|null>} Updated event or null.
 */
export async function updateEventById(eventId, patch) {
  const numericId = Number(eventId);
  if (isMysqlEnabled()) {
    await executeQuery(
      `UPDATE events
       SET title = COALESCE(?, title), description = COALESCE(?, description),
           venue_id = COALESCE(?, venue_id), category_id = COALESCE(?, category_id),
           event_date = COALESCE(?, event_date), start_time = COALESCE(?, start_time),
           end_time = COALESCE(?, end_time), seat_limit = COALESCE(?, seat_limit),
           status = COALESCE(?, status), cancel_reason = COALESCE(?, cancel_reason)
       WHERE id = ?`,
      [
        patch.title ?? null,
        patch.description ?? null,
        patch.venueId ?? null,
        patch.categoryId ?? null,
        patch.date ?? null,
        patch.startTime ? `${patch.startTime}:00` : null,
        patch.endTime ? `${patch.endTime}:00` : null,
        patch.seatLimit ?? null,
        patch.status ? toMysqlStatus(patch.status) : null,
        patch.cancelReason ?? null,
        numericId,
      ]
    );
    return findEventById(numericId);
  }
  const state = getMemoryState();
  const idx = state.events.findIndex((item) => item.id === numericId);
  if (idx === -1) {
    return null;
  }
  state.events[idx] = { ...state.events[idx], ...patch };
  return cloneRecord(state.events[idx]);
}
