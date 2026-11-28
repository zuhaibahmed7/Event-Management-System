import { Router } from 'express';
import { USER_ROLES } from '../config/constants.js';
import {
  cancelRegistrationHandler,
  getMyRegistrationsHandler,
  markAttendanceHandler,
  reviewRegistrationHandler,
} from '../controllers/registration-controller.js';
import { authenticateToken, requireRole } from '../middleware/auth-middleware.js';

const router = Router();

router.get(
  '/mine',
  authenticateToken,
  requireRole(USER_ROLES.ATTENDEE, USER_ROLES.ORGANIZER, USER_ROLES.ADMIN),
  getMyRegistrationsHandler
);
router.post(
  '/:id/cancel',
  authenticateToken,
  requireRole(USER_ROLES.ATTENDEE, USER_ROLES.ORGANIZER, USER_ROLES.ADMIN),
  cancelRegistrationHandler
);
router.post(
  '/:id/review',
  authenticateToken,
  requireRole(USER_ROLES.ORGANIZER, USER_ROLES.ADMIN),
  reviewRegistrationHandler
);
router.patch(
  '/:id/attendance',
  authenticateToken,
  requireRole(USER_ROLES.ORGANIZER, USER_ROLES.ADMIN),
  markAttendanceHandler
);

export default router;
