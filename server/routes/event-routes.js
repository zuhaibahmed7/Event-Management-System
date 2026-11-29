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

router.post('/check-clash', authenticateToken, checkClash);
router.post('/', authenticateToken, requireApprovedOrganizer, createEventHandler);
router.put('/:id', authenticateToken, requireApprovedOrganizer, updateEventHandler);
router.post('/:id/publish', authenticateToken, requireApprovedOrganizer, publishEventHandler);
router.post('/:id/cancel', authenticateToken, requireApprovedOrganizer, cancelEventHandler);
router.post('/:id/register', authenticateToken, registerForEventHandler);
router.get('/:id/registrations', authenticateToken, getEventRegistrationsHandler);

export default router;
