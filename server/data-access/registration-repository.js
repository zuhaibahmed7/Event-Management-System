import { executeQuery, isMysqlEnabled } from '../config/database.js';
import { ATTENDANCE_STATUS, REG_STATUS } from '../config/constants.js';
import { cloneRecord, getMemoryState } from './memory-store.js';

function mapStatusFromMysql(status) {
  const map = {
    PENDING: REG_STATUS.PENDING,
    APPROVED: REG_STATUS.APPROVED,
    REJECTED: REG_STATUS.REJECTED,
    CANCELLED: REG_STATUS.CANCELLED,
  };
  return map[status] || REG_STATUS.PENDING;
}

function mapAttendanceFromMysql(attendance) {
  const map = {
    NOT_MARKED: ATTENDANCE_STATUS.UNMARKED,
    PRESENT: ATTENDANCE_STATUS.PRESENT,
    ABSENT: ATTENDANCE_STATUS.ABSENT,
  };
  return map[attendance] || ATTENDANCE_STATUS.UNMARKED;
}

function mapMysqlRegRow(row) {
  if (!row) {
    return null;
  }
  return {
    id: row.id,
    reference: row.reference,
    eventId: row.event_id,
    attendeeId: row.attendee_id,
    status: mapStatusFromMysql(row.status),
    decisionReason: row.decision_reason || null,
    attendance: mapAttendanceFromMysql(row.attendance),
    registeredAt: row.registered_at,
    decidedAt: row.decided_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Lists registrations optionally filtered by eventId or attendeeId.
 * @param {object} [filters={}] - Optional eventId and attendeeId filters.
 * @returns {Promise<Array<object>>} Matching registrations.
 */
export async function listRegistrations({ eventId = null, attendeeId = null } = {}) {
  if (isMysqlEnabled()) {
    const clauses = [];
    const params = [];
    if (eventId !== null) {
      clauses.push('event_id = ?');
      params.push(Number(eventId));
    }
    if (attendeeId !== null) {
      clauses.push('attendee_id = ?');
      params.push(Number(attendeeId));
    }
    const whereSql = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = await executeQuery(
      `SELECT id, reference, event_id, attendee_id, status, decision_reason, attendance, registered_at, decided_at, updated_at
       FROM registrations ${whereSql} ORDER BY registered_at DESC`,
      params
    );
    return rows.map(mapMysqlRegRow);
  }
  return getMemoryState()
    .registrations.filter((r) => {
      if (eventId !== null && r.eventId !== Number(eventId)) return false;
      if (attendeeId !== null && r.attendeeId !== Number(attendeeId)) return false;
      return true;
    })
    .map(cloneRecord);
}

/**
 * Finds a single registration by ID.
 * @param {number|string} regId - Registration primary key.
 * @returns {Promise<object|null>} Matching registration or null.
 */
export async function findRegistrationById(regId) {
  const numericId = Number(regId);
  if (isMysqlEnabled()) {
    const rows = await executeQuery(
      'SELECT id, reference, event_id, attendee_id, status, decision_reason, attendance, registered_at, decided_at, updated_at FROM registrations WHERE id = ? LIMIT 1',
      [numericId]
    );
    return mapMysqlRegRow(rows[0]);
  }
  const reg = getMemoryState().registrations.find((r) => r.id === numericId);
  return cloneRecord(reg || null);
}

/**
 * Inserts a new registration record with generated reference number.
 * @param {object} payload - Registration details.
 * @returns {Promise<object>} Newly created registration.
 */
export async function insertRegistration(payload) {
  if (isMysqlEnabled()) {
    const tempRef = `TMP-${Date.now()}`;
    const result = await executeQuery(
      'INSERT INTO registrations (reference, event_id, attendee_id, status, attendance, decided_at) VALUES (?, ?, ?, ?, ?, ?)',
      [tempRef, payload.eventId, payload.attendeeId, payload.status.toUpperCase(), 'NOT_MARKED', payload.decidedAt]
    );
    const finalRef = `R-${String(result.insertId).padStart(4, '0')}`;
    await executeQuery('UPDATE registrations SET reference = ? WHERE id = ?', [finalRef, result.insertId]);
    return findRegistrationById(result.insertId);
  }
  const state = getMemoryState();
  const id = state.nextIds.registrations++;
  const nowIso = new Date().toISOString();
  const record = {
    id,
    reference: `R-${String(id).padStart(4, '0')}`,
    eventId: Number(payload.eventId),
    attendeeId: Number(payload.attendeeId),
    status: payload.status,
    decisionReason: null,
    attendance: ATTENDANCE_STATUS.UNMARKED,
    registeredAt: nowIso,
    decidedAt: payload.decidedAt,
    updatedAt: nowIso,
  };
  state.registrations.unshift(record);
  return cloneRecord(record);
}

/**
 * Updates an existing registration record by ID.
 * @param {number|string} regId - Target registration ID.
 * @param {object} patch - Fields to update.
 * @returns {Promise<object|null>} Updated registration or null.
 */
export async function updateRegistrationById(regId, patch) {
  const numericId = Number(regId);
  if (isMysqlEnabled()) {
    const dbAttendance = patch.attendance === ATTENDANCE_STATUS.UNMARKED ? 'NOT_MARKED' : patch.attendance?.toUpperCase();
    await executeQuery(
      'UPDATE registrations SET status = COALESCE(?, status), decision_reason = COALESCE(?, decision_reason), attendance = COALESCE(?, attendance), decided_at = COALESCE(?, decided_at) WHERE id = ?',
      [
        patch.status ? patch.status.toUpperCase() : null,
        patch.decisionReason ?? null,
        dbAttendance ?? null,
        patch.decidedAt ?? null,
        numericId,
      ]
    );
    return findRegistrationById(numericId);
  }
  const state = getMemoryState();
  const idx = state.registrations.findIndex((r) => r.id === numericId);
  if (idx === -1) {
    return null;
  }
  state.registrations[idx] = {
    ...state.registrations[idx],
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  return cloneRecord(state.registrations[idx]);
}
