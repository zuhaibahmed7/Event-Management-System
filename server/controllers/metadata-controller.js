import { HTTP_STATUS } from '../config/constants.js';
import { listCategories, listVenues, saveVenueRecord } from '../data-access/metadata-repository.js';
import { validateVenueInput } from '../middleware/validation-middleware.js';
import { getSanitizedUsers, reviewOrganizerApplication } from '../services/auth-service.js';
import { getAuditLogEntries, getSystemReport, getUserNotifications } from '../services/report-service.js';

/**
 * Handles GET /api/metadata/venues.
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} res - Express response.
 * @param {import('express').NextFunction} next - Error forwarding callback.
 */
export async function getVenuesHandler(req, res, next) {
  try {
    const activeOnly = req.query.activeOnly === 'true';
    const venues = await listVenues(activeOnly);
    res.status(HTTP_STATUS.OK).json({ venues });
  } catch (err) {
    next(err);
  }
}

/**
 * Handles POST /api/admin/venues.
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} res - Express response.
 * @param {import('express').NextFunction} next - Error forwarding callback.
 */
export async function saveVenueHandler(req, res, next) {
  try {
    const input = validateVenueInput(req.body);
    const venue = await saveVenueRecord(input);
    res.status(input.id ? HTTP_STATUS.OK : HTTP_STATUS.CREATED).json({ venue });
  } catch (err) {
    next(err);
  }
}

/**
 * Handles GET /api/metadata/categories.
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} res - Express response.
 * @param {import('express').NextFunction} next - Error forwarding callback.
 */
export async function getCategoriesHandler(req, res, next) {
  try {
    const activeOnly = req.query.activeOnly === 'true';
    const categories = await listCategories(activeOnly);
    res.status(HTTP_STATUS.OK).json({ categories });
  } catch (err) {
    next(err);
  }
}

/**
 * Handles GET /api/admin/users.
 * @param {import('express').Request} _req - Express request.
 * @param {import('express').Response} res - Express response.
 * @param {import('express').NextFunction} next - Error forwarding callback.
 */
export async function getUsersHandler(_req, res, next) {
  try {
    const users = await getSanitizedUsers();
    res.status(HTTP_STATUS.OK).json({ users });
  } catch (err) {
    next(err);
  }
}

/**
 * Handles POST /api/admin/organizers/:id/review.
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} res - Express response.
 * @param {import('express').NextFunction} next - Error forwarding callback.
 */
export async function reviewOrganizerHandler(req, res, next) {
  try {
    const user = await reviewOrganizerApplication(req.user, req.params.id, {
      approve: Boolean(req.body?.approve),
      reason: req.body?.reason,
    });
    res.status(HTTP_STATUS.OK).json({ user });
  } catch (err) {
    next(err);
  }
}

/**
 * Handles GET /api/admin/reports.
 * @param {import('express').Request} _req - Express request.
 * @param {import('express').Response} res - Express response.
 * @param {import('express').NextFunction} next - Error forwarding callback.
 */
export async function getReportsHandler(_req, res, next) {
  try {
    const report = await getSystemReport();
    res.status(HTTP_STATUS.OK).json({ report });
  } catch (err) {
    next(err);
  }
}

/**
 * Handles GET /api/admin/audit-log.
 * @param {import('express').Request} _req - Express request.
 * @param {import('express').Response} res - Express response.
 * @param {import('express').NextFunction} next - Error forwarding callback.
 */
export async function getAuditLogHandler(_req, res, next) {
  try {
    const entries = await getAuditLogEntries();
    res.status(HTTP_STATUS.OK).json({ entries });
  } catch (err) {
    next(err);
  }
}

/**
 * Handles GET /api/notifications.
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} res - Express response.
 * @param {import('express').NextFunction} next - Error forwarding callback.
 */
export async function getNotificationsHandler(req, res, next) {
  try {
    const notifications = await getUserNotifications(req.user.id);
    res.status(HTTP_STATUS.OK).json({ notifications });
  } catch (err) {
    next(err);
  }
}
