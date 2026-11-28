import { ATTENDANCE_STATUS, EVENT_STATUS, REG_STATUS, USER_ROLES } from '../config/constants.js';
import { listEvents } from '../data-access/event-repository.js';
import {
  listAuditEntries,
  listCategories,
  listNotificationsForUser,
  listVenues,
} from '../data-access/metadata-repository.js';
import { listRegistrations } from '../data-access/registration-repository.js';
import { listAllUsers } from '../data-access/user-repository.js';

/**
 * Computes aggregate platform metrics from the repository.
 * @returns {Promise<object>} Event, registration, user, and attendance summary metrics.
 */
export async function getSystemReport() {
  const [events, registrations, users, venues, categories] = await Promise.all([
    listEvents(),
    listRegistrations(),
    listAllUsers(),
    listVenues(),
    listCategories(),
  ]);

  const publishedCount = events.filter((e) => e.status === EVENT_STATUS.PUBLISHED).length;
  const cancelledCount = events.filter((e) => e.status === EVENT_STATUS.CANCELLED).length;
  const activeRegistrations = registrations.filter((r) =>
    [REG_STATUS.PENDING, REG_STATUS.APPROVED].includes(r.status)
  ).length;
  const presentCount = registrations.filter((r) => r.attendance === ATTENDANCE_STATUS.PRESENT).length;
  const pendingOrganizers = users.filter(
    (u) => u.role === USER_ROLES.ORGANIZER && !u.organizerApproved
  ).length;

  return {
    totalEvents: events.length,
    publishedEvents: publishedCount,
    cancelledEvents: cancelledCount,
    totalRegistrations: registrations.length,
    activeRegistrations,
    presentCount,
    totalUsers: users.length,
    pendingOrganizers,
    activeVenues: venues.filter((v) => v.active).length,
    activeCategories: categories.filter((c) => c.active).length,
  };
}

/**
 * Returns audit trail entries for administrators.
 * @returns {Promise<Array<object>>} Audit log records.
 */
export async function getAuditLogEntries() {
  return listAuditEntries();
}

/**
 * Returns notifications for the authenticated user.
 * @param {number|string} userId - Recipient user ID.
 * @returns {Promise<Array<object>>} User notification feed.
 */
export async function getUserNotifications(userId) {
  return listNotificationsForUser(userId);
}
