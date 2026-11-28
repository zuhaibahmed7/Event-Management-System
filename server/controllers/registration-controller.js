import { HTTP_STATUS } from '../config/constants.js';
import {
  cancelRegistration,
  listEventRegistrationsForActor,
  listMyRegistrations,
  markAttendance,
  registerForEvent,
  reviewRegistration,
} from '../services/registration-service.js';

/**
 * Handles POST /api/events/:id/register.
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} res - Express response.
 * @param {import('express').NextFunction} next - Error forwarding callback.
 */
export async function registerForEventHandler(req, res, next) {
  try {
    const registration = await registerForEvent(req.user, req.params.id);
    res.status(HTTP_STATUS.CREATED).json({ registration });
  } catch (err) {
    next(err);
  }
}

/**
 * Handles GET /api/registrations/mine.
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} res - Express response.
 * @param {import('express').NextFunction} next - Error forwarding callback.
 */
export async function getMyRegistrationsHandler(req, res, next) {
  try {
    const registrations = await listMyRegistrations(req.user.id);
    res.status(HTTP_STATUS.OK).json({ registrations });
  } catch (err) {
    next(err);
  }
}

/**
 * Handles GET /api/events/:id/registrations.
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} res - Express response.
 * @param {import('express').NextFunction} next - Error forwarding callback.
 */
export async function getEventRegistrationsHandler(req, res, next) {
  try {
    const registrations = await listEventRegistrationsForActor(req.user, req.params.id);
    res.status(HTTP_STATUS.OK).json({ registrations });
  } catch (err) {
    next(err);
  }
}

/**
 * Handles POST /api/registrations/:id/cancel.
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} res - Express response.
 * @param {import('express').NextFunction} next - Error forwarding callback.
 */
export async function cancelRegistrationHandler(req, res, next) {
  try {
    const registration = await cancelRegistration(req.user, req.params.id);
    res.status(HTTP_STATUS.OK).json({ registration });
  } catch (err) {
    next(err);
  }
}

/**
 * Handles POST /api/registrations/:id/review.
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} res - Express response.
 * @param {import('express').NextFunction} next - Error forwarding callback.
 */
export async function reviewRegistrationHandler(req, res, next) {
  try {
    const registration = await reviewRegistration(req.user, req.params.id, req.body || {});
    res.status(HTTP_STATUS.OK).json({ registration });
  } catch (err) {
    next(err);
  }
}

/**
 * Handles PATCH /api/registrations/:id/attendance.
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} res - Express response.
 * @param {import('express').NextFunction} next - Error forwarding callback.
 */
export async function markAttendanceHandler(req, res, next) {
  try {
    const registration = await markAttendance(req.user, req.params.id, req.body?.attendance);
    res.status(HTTP_STATUS.OK).json({ registration });
  } catch (err) {
    next(err);
  }
}
