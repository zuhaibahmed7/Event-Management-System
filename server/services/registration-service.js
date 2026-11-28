import {
  ATTENDANCE_STATUS,
  ERROR_CODES,
  EVENT_STATUS,
  HTTP_STATUS,
  REG_STATUS,
  USER_ROLES,
} from '../config/constants.js';
import { findEventById } from '../data-access/event-repository.js';
import { appendAuditEntry, insertNotification } from '../data-access/metadata-repository.js';
import {
  findRegistrationById,
  insertRegistration,
  listRegistrations,
  updateRegistrationById,
} from '../data-access/registration-repository.js';
import { AppError } from '../utils/app-error.js';

const eventLocks = new Map();

function hasEventStarted(ev, now = new Date()) {
  const start = new Date(`${ev.date}T${ev.startTime}:00Z`);
  return now >= start;
}

function isDeadlinePassed(ev, now = new Date()) {
  return Boolean(ev.registrationDeadline) && now > new Date(ev.registrationDeadline);
}

async function runWithEventLock(eventId, work) {
  const key = String(eventId);
  const previous = eventLocks.get(key) || Promise.resolve();
  let release;
  const current = new Promise((resolve) => {
    release = resolve;
  });
  eventLocks.set(key, previous.then(() => current));
  await previous;
  try {
    return await work();
  } finally {
    release();
    if (eventLocks.get(key) === current) {
      eventLocks.delete(key);
    }
  }
}

function assertRegistrationEligibility(ev, existingForUser, now = new Date()) {
  if (ev.status !== EVENT_STATUS.PUBLISHED) {
    throw new AppError(`Registration unavailable: event is ${ev.status}.`, {
      statusCode: HTTP_STATUS.CONFLICT,
      code: ERROR_CODES.BUSINESS_RULE,
    });
  }
  if (isDeadlinePassed(ev, now) || hasEventStarted(ev, now)) {
    throw new AppError('Registration deadline has passed or event has already started.', {
      statusCode: HTTP_STATUS.CONFLICT,
      code: ERROR_CODES.BUSINESS_RULE,
    });
  }
  if (existingForUser.some((r) => r.status === REG_STATUS.REJECTED)) {
    throw new AppError('Previous registration was rejected and cannot be resubmitted.', {
      statusCode: HTTP_STATUS.CONFLICT,
      code: ERROR_CODES.BUSINESS_RULE,
    });
  }
  if (existingForUser.some((r) => [REG_STATUS.PENDING, REG_STATUS.APPROVED].includes(r.status))) {
    throw new AppError('You are already registered for this event.', {
      statusCode: HTTP_STATUS.CONFLICT,
      code: ERROR_CODES.CONFLICT,
    });
  }
}

/**
 * Registers an authenticated attendee for a published event using serialized seat locking.
 * @param {object} user - Authenticated user.
 * @param {number|string} eventId - Target event ID.
 * @param {Date} [now=new Date()] - Optional clock override for deterministic tests.
 * @returns {Promise<object>} Newly created registration record.
 */
export async function registerForEvent(user, eventId, now = new Date()) {
  if (!user || user.role === USER_ROLES.GUEST) {
    throw new AppError('Authentication required to register.', {
      statusCode: HTTP_STATUS.UNAUTHORIZED,
      code: ERROR_CODES.UNAUTHORIZED,
    });
  }

  return runWithEventLock(eventId, async () => {
    const ev = await findEventById(eventId);
    if (!ev) {
      throw new AppError('Event not found.', { statusCode: HTTP_STATUS.NOT_FOUND, code: ERROR_CODES.NOT_FOUND });
    }
    const allRegs = await listRegistrations({ eventId: ev.id });
    const existingForUser = allRegs.filter((r) => r.attendeeId === user.id);
    assertRegistrationEligibility(ev, existingForUser, now);

    const activeCount = allRegs.filter((r) =>
      [REG_STATUS.PENDING, REG_STATUS.APPROVED].includes(r.status)
    ).length;
    if (activeCount >= ev.seatLimit) {
      throw new AppError('This event is full. No seats remaining.', {
        statusCode: HTTP_STATUS.CONFLICT,
        code: ERROR_CODES.BUSINESS_RULE,
      });
    }

    const status = ev.approvalRequired ? REG_STATUS.PENDING : REG_STATUS.APPROVED;
    const reg = await insertRegistration({
      eventId: ev.id,
      attendeeId: user.id,
      status,
      decidedAt: status === REG_STATUS.APPROVED ? now.toISOString() : null,
    });
    await insertNotification({
      recipientId: user.id,
      type: status === REG_STATUS.PENDING ? 'REGISTRATION_SUBMITTED' : 'REGISTRATION_APPROVED',
      message:
        status === REG_STATUS.PENDING
          ? `Registration ${reg.reference} submitted and awaiting approval.`
          : `Registration ${reg.reference} is confirmed.`,
      relatedEventId: ev.id,
    });
    return reg;
  });
}

/**
 * Cancels an attendee's own Pending or Approved registration before the event starts.
 * @param {object} user - Authenticated attendee.
 * @param {number|string} regId - Registration ID.
 * @param {Date} [now=new Date()] - Optional clock override.
 * @returns {Promise<object>} Cancelled registration.
 */
export async function cancelRegistration(user, regId, now = new Date()) {
  const reg = await findRegistrationById(regId);
  if (!reg) {
    throw new AppError('Registration not found.', { statusCode: HTTP_STATUS.NOT_FOUND, code: ERROR_CODES.NOT_FOUND });
  }
  if (reg.attendeeId !== user.id) {
    throw new AppError('You can only cancel your own registration.', {
      statusCode: HTTP_STATUS.FORBIDDEN,
      code: ERROR_CODES.FORBIDDEN,
    });
  }
  if (![REG_STATUS.PENDING, REG_STATUS.APPROVED].includes(reg.status)) {
    throw new AppError(`Cannot cancel a registration with status ${reg.status}.`, {
      statusCode: HTTP_STATUS.CONFLICT,
      code: ERROR_CODES.BUSINESS_RULE,
    });
  }
  const ev = await findEventById(reg.eventId);
  if (ev && hasEventStarted(ev, now)) {
    throw new AppError('Registrations cannot be cancelled after the event has started.', {
      statusCode: HTTP_STATUS.CONFLICT,
      code: ERROR_CODES.BUSINESS_RULE,
    });
  }
  return updateRegistrationById(reg.id, {
    status: REG_STATUS.CANCELLED,
    decisionReason: 'Cancelled by attendee',
  });
}

/**
 * Approves or rejects a Pending registration (Event Organizer or Admin).
 * @param {object} actor - Acting organizer or admin.
 * @param {number|string} regId - Target registration ID.
 * @param {{decision: string, reason?: string}} payload - Review action.
 * @returns {Promise<object>} Updated registration.
 */
export async function reviewRegistration(actor, regId, { decision, reason = '' }) {
  const reg = await findRegistrationById(regId);
  if (!reg) {
    throw new AppError('Registration not found.', { statusCode: HTTP_STATUS.NOT_FOUND, code: ERROR_CODES.NOT_FOUND });
  }
  const ev = await findEventById(reg.eventId);
  if (!ev) {
    throw new AppError('Associated event not found.', { statusCode: HTTP_STATUS.NOT_FOUND, code: ERROR_CODES.NOT_FOUND });
  }
  if (actor.role !== USER_ROLES.ADMIN && ev.organizerId !== actor.id) {
    throw new AppError('You do not have permission to review this registration.', {
      statusCode: HTTP_STATUS.FORBIDDEN,
      code: ERROR_CODES.FORBIDDEN,
    });
  }
  if (reg.status !== REG_STATUS.PENDING) {
    throw new AppError(`Only Pending registrations can be reviewed (current: ${reg.status}).`, {
      statusCode: HTTP_STATUS.CONFLICT,
      code: ERROR_CODES.BUSINESS_RULE,
    });
  }
  if (!['approve', 'reject'].includes(decision)) {
    throw new AppError('Decision must be approve or reject.', {
      statusCode: HTTP_STATUS.BAD_REQUEST,
      code: ERROR_CODES.VALIDATION_ERROR,
    });
  }

  const nextStatus = decision === 'approve' ? REG_STATUS.APPROVED : REG_STATUS.REJECTED;
  const cleanReason =
    nextStatus === REG_STATUS.REJECTED ? String(reason).trim() || 'Declined by organizer' : null;
  const updated = await updateRegistrationById(reg.id, {
    status: nextStatus,
    decisionReason: cleanReason,
    decidedAt: new Date().toISOString(),
  });
  await appendAuditEntry({
    actorId: actor.id,
    action: nextStatus === REG_STATUS.APPROVED ? 'APPROVED_REGISTRATION' : 'REJECTED_REGISTRATION',
    targetType: 'REGISTRATION',
    targetId: reg.id,
    details: `${reg.reference}${cleanReason ? ` - ${cleanReason}` : ''}`,
  });
  return updated;
}

/**
 * Marks attendance (Present or Absent) for an Approved registration after event start.
 * @param {object} actor - Organizer or Admin.
 * @param {number|string} regId - Registration ID.
 * @param {string} attendanceStatus - Present or Absent.
 * @param {Date} [now=new Date()] - Optional clock override.
 * @returns {Promise<object>} Updated registration.
 */
export async function markAttendance(actor, regId, attendanceStatus, now = new Date()) {
  if (![ATTENDANCE_STATUS.PRESENT, ATTENDANCE_STATUS.ABSENT].includes(attendanceStatus)) {
    throw new AppError('Attendance status must be Present or Absent.', {
      statusCode: HTTP_STATUS.BAD_REQUEST,
      code: ERROR_CODES.VALIDATION_ERROR,
    });
  }
  const reg = await findRegistrationById(regId);
  if (!reg) {
    throw new AppError('Registration not found.', { statusCode: HTTP_STATUS.NOT_FOUND, code: ERROR_CODES.NOT_FOUND });
  }
  const ev = await findEventById(reg.eventId);
  if (!ev) {
    throw new AppError('Event not found.', { statusCode: HTTP_STATUS.NOT_FOUND, code: ERROR_CODES.NOT_FOUND });
  }
  if (actor.role !== USER_ROLES.ADMIN && ev.organizerId !== actor.id) {
    throw new AppError('You do not have permission to mark attendance.', {
      statusCode: HTTP_STATUS.FORBIDDEN,
      code: ERROR_CODES.FORBIDDEN,
    });
  }
  if (reg.status !== REG_STATUS.APPROVED) {
    throw new AppError('Attendance can only be marked for Approved attendees.', {
      statusCode: HTTP_STATUS.CONFLICT,
      code: ERROR_CODES.BUSINESS_RULE,
    });
  }
  if (!hasEventStarted(ev, now)) {
    throw new AppError('Attendance marking opens once the event start time is reached.', {
      statusCode: HTTP_STATUS.CONFLICT,
      code: ERROR_CODES.BUSINESS_RULE,
    });
  }
  return updateRegistrationById(reg.id, { attendance: attendanceStatus });
}

/**
 * Lists all registrations belonging to the authenticated attendee.
 * @param {number|string} attendeeId - Attendee user ID.
 * @returns {Promise<Array<object>>} Attendee registrations.
 */
export async function listMyRegistrations(attendeeId) {
  return listRegistrations({ attendeeId });
}

/**
 * Lists registrations for an event after verifying organizer/admin authorization.
 * @param {object} actor - Acting organizer or admin.
 * @param {number|string} eventId - Target event ID.
 * @returns {Promise<Array<object>>} Event registrations.
 */
export async function listEventRegistrationsForActor(actor, eventId) {
  const ev = await findEventById(eventId);
  if (!ev) {
    throw new AppError('Event not found.', { statusCode: HTTP_STATUS.NOT_FOUND, code: ERROR_CODES.NOT_FOUND });
  }
  if (actor.role !== USER_ROLES.ADMIN && ev.organizerId !== actor.id) {
    throw new AppError('You do not have permission to view these registrations.', {
      statusCode: HTTP_STATUS.FORBIDDEN,
      code: ERROR_CODES.FORBIDDEN,
    });
  }
  return listRegistrations({ eventId: ev.id });
}
