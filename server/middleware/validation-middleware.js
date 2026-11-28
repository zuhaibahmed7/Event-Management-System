import { ERROR_CODES, HTTP_STATUS, USER_ROLES } from '../config/constants.js';
import { AppError } from '../utils/app-error.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_REGEX = /^\d{2}:\d{2}$/;

function throwValidationError(message, fieldErrors) {
  throw new AppError(message, {
    statusCode: HTTP_STATUS.BAD_REQUEST,
    code: ERROR_CODES.VALIDATION_ERROR,
    fieldErrors,
  });
}

/**
 * Validates signup request fields on the server.
 * @param {object} body - Request body.
 * @returns {object} Normalized signup fields.
 */
export function validateSignupInput(body) {
  const errors = {};
  const name = String(body?.name || '').trim();
  const email = String(body?.email || '').trim().toLowerCase();
  const password = String(body?.password || '');
  const role = String(body?.role || USER_ROLES.ATTENDEE).toLowerCase();
  const organization = String(body?.organization || '').trim();

  if (name.length < 2) errors.name = 'Name must be at least 2 characters.';
  if (!EMAIL_REGEX.test(email)) errors.email = 'Enter a valid email address.';
  if (password.length < 8) errors.password = 'Password must be at least 8 characters.';
  if (password.length > 64) errors.password = 'Password must not exceed 64 characters.';
  if (!/[a-zA-Z]/.test(password)) errors.password = 'Password must contain at least one letter.';
  if (!/[0-9]/.test(password)) errors.password = 'Password must contain at least one digit.';
  if (![USER_ROLES.ATTENDEE, USER_ROLES.ORGANIZER].includes(role)) {
    errors.role = 'Role must be attendee or organizer.';
  }
  if (role === USER_ROLES.ORGANIZER && organization.length < 3) {
    errors.organization = 'Organizers must provide an organization or society name.';
  }

  if (Object.keys(errors).length > 0) {
    throwValidationError('Invalid signup payload.', errors);
  }
  return { name, email, password, role, organization: organization || 'Campus Student' };
}

/**
 * Validates login request credentials.
 * @param {object} body - Request body.
 * @returns {{email: string, password: string}} Normalized login input.
 */
export function validateLoginInput(body) {
  const email = String(body?.email || '').trim().toLowerCase();
  const password = String(body?.password || '');
  const errors = {};
  if (!EMAIL_REGEX.test(email)) errors.email = 'Valid email is required.';
  if (!password) errors.password = 'Password is required.';
  if (Object.keys(errors).length > 0) {
    throwValidationError('Invalid login credentials format.', errors);
  }
  return { email, password };
}

function collectBasicEventErrors(body) {
  const errors = {};
  if (String(body?.title || '').trim().length < 4) {
    errors.title = 'Title must be at least 4 characters.';
  }
  if (String(body?.description || '').trim().length < 15) {
    errors.description = 'Description must be at least 15 characters.';
  }
  if (!Number.isInteger(Number(body?.venueId)) || Number(body.venueId) <= 0) {
    errors.venueId = 'Valid venueId is required.';
  }
  if (!Number.isInteger(Number(body?.categoryId)) || Number(body.categoryId) <= 0) {
    errors.categoryId = 'Valid categoryId is required.';
  }
  return errors;
}

function collectScheduleEventErrors(body, errors) {
  if (!DATE_REGEX.test(String(body?.date || ''))) {
    errors.date = 'Event date must follow YYYY-MM-DD.';
  }
  if (!TIME_REGEX.test(String(body?.startTime || ''))) {
    errors.startTime = 'Start time must follow HH:MM.';
  }
  if (!TIME_REGEX.test(String(body?.endTime || ''))) {
    errors.endTime = 'End time must follow HH:MM.';
  }
  if (!errors.startTime && !errors.endTime && body.endTime <= body.startTime) {
    errors.endTime = 'End time must be after start time.';
  }
  const seatLimit = Number(body?.seatLimit);
  if (!Number.isInteger(seatLimit) || seatLimit <= 0) {
    errors.seatLimit = 'Seat limit must be a positive integer.';
  }
  if (!body?.registrationDeadline || Number.isNaN(Date.parse(body.registrationDeadline))) {
    errors.registrationDeadline = 'Valid registrationDeadline ISO timestamp is required.';
  }
  return errors;
}

/**
 * Validates event creation or update payloads.
 * @param {object} body - Request payload.
 * @returns {object} Sanitized event input.
 */
export function validateEventInput(body) {
  const errors = collectScheduleEventErrors(body, collectBasicEventErrors(body));
  if (Object.keys(errors).length > 0) {
    throwValidationError('Invalid event details.', errors);
  }
  return {
    title: String(body.title).trim(),
    description: String(body.description).trim(),
    venueId: Number(body.venueId),
    categoryId: Number(body.categoryId),
    date: String(body.date),
    startTime: String(body.startTime),
    endTime: String(body.endTime),
    seatLimit: Number(body.seatLimit),
    registrationDeadline: String(body.registrationDeadline),
    approvalRequired: Boolean(body.approvalRequired),
  };
}

/**
 * Validates venue creation/update payload.
 * @param {object} body - Request payload.
 * @returns {object} Sanitized venue input.
 */
export function validateVenueInput(body) {
  const errors = {};
  const name = String(body?.name || '').trim();
  const location = String(body?.location || '').trim();
  const capacity = Number(body?.capacity);
  if (name.length < 2) errors.name = 'Venue name is required.';
  if (location.length < 2) errors.location = 'Venue location is required.';
  if (!Number.isInteger(capacity) || capacity <= 0) errors.capacity = 'Capacity must be positive.';
  if (Object.keys(errors).length > 0) {
    throwValidationError('Invalid venue payload.', errors);
  }
  return { id: body?.id ? Number(body.id) : null, name, location, capacity };
}
