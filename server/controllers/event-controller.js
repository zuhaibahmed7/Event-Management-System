import { HTTP_STATUS } from '../config/constants.js';
import { validateEventInput } from '../middleware/validation-middleware.js';
import {
  cancelEvent,
  createEvent,
  detectVenueClash,
  getEventDetails,
  listPublicEvents,
  publishEvent,
  updateEvent,
} from '../services/event-service.js';

/**
 * Handles GET /api/events.
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} res - Express response.
 * @param {import('express').NextFunction} next - Error forwarding callback.
 */
export async function getPublicEvents(req, res, next) {
  try {
    const events = await listPublicEvents(req.query);
    res.status(HTTP_STATUS.OK).json({ events });
  } catch (err) {
    next(err);
  }
}

/**
 * Handles GET /api/events/:id.
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} res - Express response.
 * @param {import('express').NextFunction} next - Error forwarding callback.
 */
export async function getEventById(req, res, next) {
  try {
    const event = await getEventDetails(req.params.id);
    res.status(HTTP_STATUS.OK).json({ event });
  } catch (err) {
    next(err);
  }
}

/**
 * Handles POST /api/events/check-clash.
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} res - Express response.
 * @param {import('express').NextFunction} next - Error forwarding callback.
 */
export async function checkClash(req, res, next) {
  try {
    const clash = await detectVenueClash(req.body || {});
    res.status(HTTP_STATUS.OK).json({ hasClash: Boolean(clash), clash });
  } catch (err) {
    next(err);
  }
}

/**
 * Handles POST /api/events.
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} res - Express response.
 * @param {import('express').NextFunction} next - Error forwarding callback.
 */
export async function createEventHandler(req, res, next) {
  try {
    const input = validateEventInput(req.body);
    const event = await createEvent(req.user, input);
    res.status(HTTP_STATUS.CREATED).json({ event });
  } catch (err) {
    next(err);
  }
}

/**
 * Handles PUT /api/events/:id.
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} res - Express response.
 * @param {import('express').NextFunction} next - Error forwarding callback.
 */
export async function updateEventHandler(req, res, next) {
  try {
    const input = validateEventInput(req.body);
    const event = await updateEvent(req.user, req.params.id, input);
    res.status(HTTP_STATUS.OK).json({ event });
  } catch (err) {
    next(err);
  }
}

/**
 * Handles POST /api/events/:id/publish.
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} res - Express response.
 * @param {import('express').NextFunction} next - Error forwarding callback.
 */
export async function publishEventHandler(req, res, next) {
  try {
    const event = await publishEvent(req.user, req.params.id);
    res.status(HTTP_STATUS.OK).json({ event });
  } catch (err) {
    next(err);
  }
}

/**
 * Handles POST /api/events/:id/cancel.
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} res - Express response.
 * @param {import('express').NextFunction} next - Error forwarding callback.
 */
export async function cancelEventHandler(req, res, next) {
  try {
    const result = await cancelEvent(req.user, req.params.id, req.body?.reason);
    res.status(HTTP_STATUS.OK).json(result);
  } catch (err) {
    next(err);
  }
}
