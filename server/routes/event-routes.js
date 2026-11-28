import { Router } from 'express';
import { USER_ROLES } from '../config/constants.js';
import {
  cancelEventHandler,
  checkClash,
  createEventHandler,
  getEventById,
  getPublicEvents,
  publishEventHandler,
  updateEventHandler,
} from '../controllers/event-controller.js';
import {
  getEventRegistrationsHandler,
  registerForEventHandler,
} from '../controllers/registration-controller.js';
import {
  authenticateToken,
  requireApprovedOrganizer,
  requireRole,
} from '../middleware/auth-middleware.js';

const router = Router();

router.get('/', getPublicEvents);
router.get('/:id', getEventById);

router.post(
  '/check-clash',
  authenticateToken,
  requireRole(USER_ROLES.ORGANIZER, USER_ROLES.ADMIN),
  checkClash
);
router.post(
  '/',
  authenticateToken,
  requireRole(USER_ROLES.ORGANIZER, USER_ROLES.ADMIN),
  requireApprovedOrganizer,
  createEventHandler
);
router.put(
  '/:id',
  authenticateToken,
  requireRole(USER_ROLES.ORGANIZER, USER_ROLES.ADMIN),
  requireApprovedOrganizer,
  updateEventHandler
);
router.post(
  '/:id/publish',
  authenticateToken,
  requireRole(USER_ROLES.ORGANIZER, USER_ROLES.ADMIN),
  requireApprovedOrganizer,
  publishEventHandler
);
router.post(
  '/:id/cancel',
  authenticateToken,
  requireRole(USER_ROLES.ORGANIZER, USER_ROLES.ADMIN),
  requireApprovedOrganizer,
  cancelEventHandler
);
router.post(
  '/:id/register',
  authenticateToken,
  requireRole(USER_ROLES.ATTENDEE, USER_ROLES.ORGANIZER, USER_ROLES.ADMIN),
  registerForEventHandler
);
router.get(
  '/:id/registrations',
  authenticateToken,
  requireRole(USER_ROLES.ORGANIZER, USER_ROLES.ADMIN),
  getEventRegistrationsHandler
);

export default router;
