import bcrypt from 'bcryptjs';
import { ERROR_CODES, HTTP_STATUS, USER_ROLES, USER_STATUS } from '../config/constants.js';
import { getEnvConfig } from '../config/env.js';
import { appendAuditEntry, insertNotification } from '../data-access/metadata-repository.js';
import {
  findUserByEmail,
  findUserById,
  insertUser,
  listAllUsers,
  updateUserById,
} from '../data-access/user-repository.js';
import { AppError } from '../utils/app-error.js';
import { signAuthToken } from '../utils/token-service.js';

function sanitizeUser(user) {
  if (!user) {
    return null;
  }
  const { passwordHash: _removed, ...safe } = user;
  return safe;
}

/**
 * Registers a new attendee or pending organizer with bcrypt-hashed password.
 * @param {object} input - Validated signup input.
 * @returns {Promise<{user: object, token: string}>} Created user and bearer token.
 */
export async function signupUser(input) {
  const existing = await findUserByEmail(input.email);
  if (existing) {
    throw new AppError('An account with this email already exists.', {
      statusCode: HTTP_STATUS.CONFLICT,
      code: ERROR_CODES.CONFLICT,
    });
  }
  const passwordHash = await bcrypt.hash(input.password, getEnvConfig().bcryptRounds);
  const isOrg = input.role === USER_ROLES.ORGANIZER;
  const user = await insertUser({
    name: input.name,
    email: input.email,
    passwordHash,
    role: input.role,
    status: isOrg ? USER_STATUS.PENDING_APPROVAL : USER_STATUS.ACTIVE,
    organization: input.organization,
  });

  if (isOrg) {
    const admins = (await listAllUsers()).filter((u) => u.role === USER_ROLES.ADMIN && u.active);
    await Promise.all(
      admins.map((admin) =>
        insertNotification({
          recipientId: admin.id,
          type: 'ORGANIZER_APPROVAL',
          message: `${user.name} (${user.organization}) applied for organizer access.`,
        })
      )
    );
  }

  const token = signAuthToken({ sub: user.id, role: user.role, email: user.email });
  return { user: sanitizeUser(user), token };
}

/**
 * Authenticates a user by verifying bcrypt password hash and account status.
 * @param {object} credentials - Validated email and plaintext password.
 * @returns {Promise<{user: object, token: string}>} Authenticated user and bearer token.
 */
export async function loginUser({ email, password }) {
  const user = await findUserByEmail(email);
  if (!user) {
    throw new AppError('Invalid email or password.', {
      statusCode: HTTP_STATUS.UNAUTHORIZED,
      code: ERROR_CODES.UNAUTHORIZED,
    });
  }
  if (!user.active || user.status === USER_STATUS.DEACTIVATED) {
    throw new AppError('This account has been deactivated by an administrator.', {
      statusCode: HTTP_STATUS.FORBIDDEN,
      code: ERROR_CODES.FORBIDDEN,
    });
  }
  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) {
    throw new AppError('Invalid email or password.', {
      statusCode: HTTP_STATUS.UNAUTHORIZED,
      code: ERROR_CODES.UNAUTHORIZED,
    });
  }
  const token = signAuthToken({ sub: user.id, role: user.role, email: user.email });
  return { user: sanitizeUser(user), token };
}

/**
 * Returns sanitized user profile by ID.
 * @param {number|string} userId - User ID.
 * @returns {Promise<object>} Safe user object.
 */
export async function getUserProfile(userId) {
  const user = await findUserById(userId);
  if (!user) {
    throw new AppError('User not found.', {
      statusCode: HTTP_STATUS.NOT_FOUND,
      code: ERROR_CODES.NOT_FOUND,
    });
  }
  return sanitizeUser(user);
}

/**
 * Approves or rejects a pending organizer application (Admin only).
 * @param {object} adminUser - Acting administrator.
 * @param {number|string} targetUserId - Organizer applicant ID.
 * @param {{approve: boolean, reason?: string}} decision - Approval decision.
 * @returns {Promise<object>} Updated organizer record.
 */
export async function reviewOrganizerApplication(adminUser, targetUserId, { approve, reason = '' }) {
  const target = await findUserById(targetUserId);
  if (!target || target.role !== USER_ROLES.ORGANIZER) {
    throw new AppError('Organizer application not found.', {
      statusCode: HTTP_STATUS.NOT_FOUND,
      code: ERROR_CODES.NOT_FOUND,
    });
  }
  const nextStatus = approve ? USER_STATUS.ACTIVE : USER_STATUS.DEACTIVATED;
  const updated = await updateUserById(target.id, { status: nextStatus });

  await insertNotification({
    recipientId: target.id,
    type: 'ORGANIZER_APPROVAL',
    message: approve
      ? 'Your organizer application has been approved.'
      : `Your organizer application was declined. ${reason}`.trim(),
  });
  await appendAuditEntry({
    actorId: adminUser.id,
    action: approve ? 'APPROVED_ORGANIZER' : 'REJECTED_ORGANIZER',
    targetType: 'USER',
    targetId: target.id,
    details: `${target.name} (${target.organization})`,
  });

  return sanitizeUser(updated);
}

/**
 * Lists all users with password hashes stripped (Admin only).
 * @returns {Promise<Array<object>>} Sanitized user list.
 */
export async function getSanitizedUsers() {
  const users = await listAllUsers();
  return users.map(sanitizeUser);
}
