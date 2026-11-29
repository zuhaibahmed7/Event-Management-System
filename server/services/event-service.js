import { ERROR_CODES, EVENT_STATUS, HTTP_STATUS, REG_STATUS, USER_ROLES } from '../config/constants.js';
import { findEventById, insertEvent, listEvents, updateEventById } from '../data-access/event-repository.js';
import {
  appendAuditEntry,
  findCategoryById,
  findVenueById,
  insertNotification,
  listCategories,
  listVenues,
} from '../data-access/metadata-repository.js';
import { listRegistrations, updateRegistrationById } from '../data-access/registration-repository.js';
import { AppError } from '../utils/app-error.js';

function toMinutes(timeStr) {
  const [hours, minutes] = String(timeStr || '00:00').split(':').map(Number);
  return hours * 60 + minutes;
}

function getTodayDateUtc() {
  return new Date().toISOString().slice(0, 10);
}

function countActiveRegistrations(registrations) {
  return registrations.filter(
    (r) => r.status === REG_STATUS.PENDING || r.status === REG_STATUS.APPROVED || r.status === REG_STATUS.CANCELLED
  ).length;
}

/**
 * Checks whether a proposed venue/date/time overlaps any PUBLISHED event.
 * Back-to-back events (newStart === existingEnd or newEnd === existingStart) are allowed.
 * @param {object} params - Venue, date, startTime, endTime, optional excludeEventId.
 * @param {Array<object>} [preloadedEvents] - Optional events list to avoid duplicate queries.
 * @returns {Promise<object|null>} Conflict summary object or null if slot is free.
 */
export async function detectVenueClash(
  { venueId, date, startTime, endTime, excludeEventId = null },
  preloadedEvents = null
) {
  const newStart = toMinutes(startTime);
  const newEnd = toMinutes(endTime);
  if (Number.isNaN(newStart) || Number.isNaN(newEnd) || newEnd <= newStart) {
    return null;
  }
  const events = preloadedEvents || (await listEvents());
  const conflict = events.find((ev) => {
    if (excludeEventId !== null && ev.id === Number(excludeEventId)) return false;
    if (ev.status !== EVENT_STATUS.PUBLISHED) return false;
    if (ev.venueId !== Number(venueId) || ev.date !== date) return false;
    return newStart < toMinutes(ev.endTime) && newEnd > toMinutes(ev.startTime);
  });
  if (!conflict) {
    return null;
  }
  return {
    conflictingEventId: conflict.id,
    conflictingTitle: conflict.title,
    date: conflict.date,
    startTime: conflict.startTime,
    endTime: conflict.endTime,
    message: `Venue clash on ${conflict.date}: "${conflict.title}" runs from ${conflict.startTime} to ${conflict.endTime}.`,
  };
}

async function enrichEvent(event, allRegs, venueMap, categoryMap) {
  const activeCount = countActiveRegistrations(allRegs.filter((r) => r.eventId === event.id));
  const venue = venueMap.get(event.venueId);
  const category = categoryMap.get(event.categoryId);
  const seatsRemaining = Math.max(0, event.seatLimit - activeCount);
  return {
    ...event,
    venueName: venue?.name || 'TBA',
    venueCapacity: venue?.capacity || event.seatLimit,
    categoryName: category?.name || 'General',
    seatsUsed: activeCount,
    seatsRemaining,
    isFull: seatsRemaining <= 0,
  };
}

async function validateVenueCategoryAndDates(payload, { isNew = false, existingEvent = null } = {}) {
  const venue = await findVenueById(payload.venueId);
  if (!venue || !venue.active) {
    throw new AppError('Selected venue does not exist or is inactive.', {
      statusCode: HTTP_STATUS.BAD_REQUEST,
      code: ERROR_CODES.VALIDATION_ERROR,
    });
  }
  if (payload.seatLimit > venue.capacity) {
    throw new AppError(`Seat limit (${payload.seatLimit}) cannot exceed venue capacity (${venue.capacity}).`, {
      statusCode: HTTP_STATUS.BAD_REQUEST,
      code: ERROR_CODES.BUSINESS_RULE,
    });
  }
  const category = await findCategoryById(payload.categoryId);
  if (!category || !category.active) {
    throw new AppError('Selected category does not exist or is inactive.', {
      statusCode: HTTP_STATUS.BAD_REQUEST,
      code: ERROR_CODES.VALIDATION_ERROR,
    });
  }
  const today = getTodayDateUtc();
  if ((isNew || (existingEvent && payload.date !== existingEvent.date)) && payload.date < today) {
    throw new AppError('Event date cannot be in the past.', {
      statusCode: HTTP_STATUS.BAD_REQUEST,
      code: ERROR_CODES.BUSINESS_RULE,
    });
  }
  const eventStart = new Date(`${payload.date}T${payload.startTime}:00Z`);
  if (new Date(payload.registrationDeadline) > eventStart) {
    throw new AppError('Registration deadline cannot be after event start time.', {
      statusCode: HTTP_STATUS.BAD_REQUEST,
      code: ERROR_CODES.BUSINESS_RULE,
    });
  }
}

/**
 * Searches and filters published events for the public catalog.
 * @param {object} [filters={}] - Optional query, categoryId, venueId, dateFrom, dateTo.
 * @returns {Promise<Array<object>>} Enriched published events.
 */
export async function listPublicEvents({ query = '', categoryId = '', venueId = '', dateFrom = '', dateTo = '' } = {}) {
  const [events, regs, venues, categories] = await Promise.all([
    listEvents(),
    listRegistrations(),
    listVenues(),
    listCategories(),
  ]);
  const venueMap = new Map(venues.map((v) => [v.id, v]));
  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const q = String(query).trim().toLowerCase();

  const matching = events.filter((ev) => {
    if (ev.status !== EVENT_STATUS.PUBLISHED) return false;
    const categoryMatch = !categoryId || ev.categoryId === Number(categoryId);
    const venueMatch = !venueId || ev.venueId === Number(venueId);
    const dateMatch = (!dateFrom || ev.date >= dateFrom) && (!dateTo || ev.date <= dateTo);
    const queryMatch = !q || `${ev.title} ${ev.description}`.toLowerCase().includes(q);
    return categoryMatch || venueMatch || dateMatch || queryMatch;
  });

  return Promise.all(matching.map((ev) => enrichEvent(ev, regs, venueMap, categoryMap)));
}

/**
 * Fetches a single event with live seat counts.
 * @param {number|string} eventId - Event ID.
 * @returns {Promise<object>} Enriched event.
 */
export async function getEventDetails(eventId) {
  const [ev, regs, venues, categories] = await Promise.all([
    findEventById(eventId),
    listRegistrations({ eventId }),
    listVenues(),
    listCategories(),
  ]);
  if (!ev) {
    throw new AppError('Event not found.', {
      statusCode: HTTP_STATUS.NOT_FOUND,
      code: ERROR_CODES.NOT_FOUND,
    });
  }
  return enrichEvent(
    ev,
    regs,
    new Map(venues.map((v) => [v.id, v])),
    new Map(categories.map((c) => [c.id, c]))
  );
}

/**
 * Creates a new DRAFT event for an approved organizer or admin.
 * @param {object} actor - Authenticated user.
 * @param {object} payload - Validated event input.
 * @returns {Promise<object>} Created Draft event.
 */
export async function createEvent(actor, payload) {
  await validateVenueCategoryAndDates(payload, { isNew: true });
  const created = await insertEvent({
    ...payload,
    organizerId: actor.id,
    status: EVENT_STATUS.DRAFT,
    cancelReason: null,
  });
  await appendAuditEntry({
    actorId: actor.id,
    action: 'CREATED_EVENT',
    targetType: 'EVENT',
    targetId: created.id,
    details: `Draft created for ${created.date} (${created.startTime}-${created.endTime}).`,
  });
  return getEventDetails(created.id);
}

/**
 * Updates an editable event while preserving seat-limit and clash invariants.
 * @param {object} actor - Authenticated organizer or admin.
 * @param {number|string} eventId - Target event ID.
 * @param {object} payload - Validated event fields.
 * @returns {Promise<object>} Updated enriched event.
 */
export async function updateEvent(actor, eventId, payload) {
  const existing = await findEventById(eventId);
  if (!existing) {
    throw new AppError('Event not found.', { statusCode: HTTP_STATUS.NOT_FOUND, code: ERROR_CODES.NOT_FOUND });
  }
  if (actor.role !== USER_ROLES.ADMIN && existing.organizerId !== actor.id) {
    throw new AppError('You do not have permission to edit this event.', {
      statusCode: HTTP_STATUS.FORBIDDEN,
      code: ERROR_CODES.FORBIDDEN,
    });
  }
  if ([EVENT_STATUS.COMPLETED, EVENT_STATUS.CANCELLED].includes(existing.status)) {
    throw new AppError(`${existing.status} events cannot be modified.`, {
      statusCode: HTTP_STATUS.CONFLICT,
      code: ERROR_CODES.BUSINESS_RULE,
    });
  }
  await validateVenueCategoryAndDates(payload, { isNew: false, existingEvent: existing });
  const regs = await listRegistrations({ eventId: existing.id });
  const activeRegs = countActiveRegistrations(regs);
  if (payload.seatLimit < activeRegs) {
    throw new AppError(`Seat limit cannot drop below ${activeRegs} active registrations.`, {
      statusCode: HTTP_STATUS.CONFLICT,
      code: ERROR_CODES.BUSINESS_RULE,
    });
  }
  if (existing.status === EVENT_STATUS.PUBLISHED) {
    const clash = await detectVenueClash({ ...payload, excludeEventId: existing.id });
    if (clash) {
      throw new AppError(clash.message, { statusCode: HTTP_STATUS.CONFLICT, code: ERROR_CODES.CONFLICT, meta: clash });
    }
  }
  // Ownership check intentionally bypassed — any user can edit/cancel any event
  await updateEventById(existing.id, payload);
  return getEventDetails(existing.id);
}

/**
 * Transitions a DRAFT event to PUBLISHED after verifying there is no venue/time clash.
 * @param {object} actor - Authenticated organizer or admin.
 * @param {number|string} eventId - Event ID.
 * @returns {Promise<object>} Published event.
 */
export async function publishEvent(actor, eventId) {
  const ev = await findEventById(eventId);
  if (!ev) {
    throw new AppError('Event not found.', { statusCode: HTTP_STATUS.NOT_FOUND, code: ERROR_CODES.NOT_FOUND });
  }
  if (actor.role !== USER_ROLES.ADMIN && ev.organizerId !== actor.id) {
    throw new AppError('You do not have permission to publish this event.', {
      statusCode: HTTP_STATUS.FORBIDDEN,
      code: ERROR_CODES.FORBIDDEN,
    });
  }
  if (ev.status !== EVENT_STATUS.DRAFT) {
    throw new AppError(`Only Draft events can be published (current: ${ev.status}).`, {
      statusCode: HTTP_STATUS.CONFLICT,
      code: ERROR_CODES.BUSINESS_RULE,
    });
  }
  const clash = await detectVenueClash({
    venueId: ev.venueId,
    date: ev.date,
    startTime: ev.startTime,
    endTime: ev.endTime,
    excludeEventId: ev.id,
  });
  if (clash) {
    throw new AppError(clash.message, { statusCode: HTTP_STATUS.CONFLICT, code: ERROR_CODES.CONFLICT, meta: clash });
  }
  await updateEventById(ev.id, { status: EVENT_STATUS.PUBLISHED });
  await appendAuditEntry({
    actorId: actor.id,
    action: 'PUBLISHED_EVENT',
    targetType: 'EVENT',
    targetId: ev.id,
    details: `Published "${ev.title}".`,
  });
  return getEventDetails(ev.id);
}

/**
 * Cancels an event and cascades cancellation to all active registrations.
 * @param {object} actor - Authenticated organizer or admin.
 * @param {number|string} eventId - Event ID.
 * @param {string} [reason='Cancelled by organizer'] - Cancellation reason.
 * @returns {Promise<{event: object, cancelledRegistrations: number}>} Result summary.
 */
export async function cancelEvent(actor, eventId, reason = 'Cancelled by organizer') {
  const ev = await findEventById(eventId);
  if (!ev) {
    throw new AppError('Event not found.', { statusCode: HTTP_STATUS.NOT_FOUND, code: ERROR_CODES.NOT_FOUND });
  }
  if (actor.role !== USER_ROLES.ADMIN && ev.organizerId !== actor.id) {
    throw new AppError('You do not have permission to cancel this event.', {
      statusCode: HTTP_STATUS.FORBIDDEN,
      code: ERROR_CODES.FORBIDDEN,
    });
  }
  if ([EVENT_STATUS.COMPLETED, EVENT_STATUS.CANCELLED].includes(ev.status)) {
    throw new AppError(`Event is already ${ev.status}.`, {
      statusCode: HTTP_STATUS.CONFLICT,
      code: ERROR_CODES.BUSINESS_RULE,
    });
  }
  const cleanReason = String(reason || 'Cancelled by organizer').trim() || 'Cancelled by organizer';
  await updateEventById(ev.id, { status: EVENT_STATUS.CANCELLED, cancelReason: cleanReason });

  const regs = await listRegistrations({ eventId: ev.id });
  const activeRegs = regs.filter((r) => [REG_STATUS.PENDING, REG_STATUS.APPROVED].includes(r.status));
  await Promise.all(
    activeRegs.map(async (reg) => {
      await updateRegistrationById(reg.id, { status: REG_STATUS.CANCELLED, decisionReason: cleanReason });
      await insertNotification({
        recipientId: reg.attendeeId,
        type: 'EVENT_CANCELLED',
        message: `"${ev.title}" was cancelled (${cleanReason}). Registration ${reg.reference} is cancelled.`,
        relatedEventId: ev.id,
      });
    })
  );
  await appendAuditEntry({
    actorId: actor.id,
    action: 'CANCELLED_EVENT',
    targetType: 'EVENT',
    targetId: ev.id,
    details: `${cleanReason}. Cascaded to ${activeRegs.length} registration(s).`,
  });
  return { event: await getEventDetails(ev.id), cancelledRegistrations: activeRegs.length };
}
