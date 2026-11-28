import { Router } from 'express';
import { USER_ROLES } from '../config/constants.js';
import {
  getAuditLogHandler,
  getCategoriesHandler,
  getNotificationsHandler,
  getReportsHandler,
  getUsersHandler,
  getVenuesHandler,
  reviewOrganizerHandler,
  saveVenueHandler,
} from '../controllers/metadata-controller.js';
import { authenticateToken, requireRole } from '../middleware/auth-middleware.js';

export const metadataRouter = Router();
metadataRouter.get('/venues', getVenuesHandler);
metadataRouter.get('/categories', getCategoriesHandler);

export const notificationRouter = Router();
notificationRouter.get('/', authenticateToken, getNotificationsHandler);

export const adminRouter = Router();
adminRouter.use(authenticateToken, requireRole(USER_ROLES.ADMIN));
adminRouter.get('/users', getUsersHandler);
adminRouter.post('/organizers/:id/review', reviewOrganizerHandler);
adminRouter.post('/venues', saveVenueHandler);
adminRouter.get('/reports', getReportsHandler);
adminRouter.get('/audit-log', getAuditLogHandler);
