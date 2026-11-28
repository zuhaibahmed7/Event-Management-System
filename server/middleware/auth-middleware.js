import { ERROR_CODES, HTTP_STATUS, USER_ROLES, USER_STATUS } from '../config/constants.js';
import { findUserById } from '../data-access/user-repository.js';
import { AppError } from '../utils/app-error.js';
import { verifyAuthToken } from '../utils/token-service.js';

function extractBearerToken(req) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.slice(7).trim();
}

/**
 * Verifies the Bearer token and attaches the live user record to req.user.
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} _res - Express response.
 * @param {import('express').NextFunction} next - Express next callback.
 * @returns {Promise<void>} Resolves after auth check.
 */
export async function authenticateToken(req, _res, next) {
  try {
    const token = extractBearerToken(req);
    const claims = verifyAuthToken(token);
    if (!claims || !claims.sub) {
      throw new AppError('Authentication required.', {
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        code: ERROR_CODES.UNAUTHORIZED,
      });
    }
    const user = await findUserById(claims.sub);
    if (!user || user.status === USER_STATUS.DEACTIVATED) {
      throw new AppError('Account is invalid or deactivated.', {
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        code: ERROR_CODES.UNAUTHORIZED,
      });
    }
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Builds middleware restricting access to specific user roles.
 * @param {...string} allowedRoles - Permitted role identifiers.
 * @returns {import('express').RequestHandler} Express middleware function.
 */
export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return next(
        new AppError('You do not have permission to perform this action.', {
          statusCode: HTTP_STATUS.FORBIDDEN,
          code: ERROR_CODES.FORBIDDEN,
        })
      );
    }
    return next();
  };
}

/**
 * Ensures an organizer account has been approved by an administrator before creating events.
 * Admins bypass this check.
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} _res - Express response.
 * @param {import('express').NextFunction} next - Express next callback.
 */
export function requireApprovedOrganizer(req, _res, next) {
  if (!req.user) {
    return next(
      new AppError('Authentication required.', {
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        code: ERROR_CODES.UNAUTHORIZED,
      })
    );
  }
  if (req.user.role === USER_ROLES.ORGANIZER && !req.user.organizerApproved) {
    return next(
      new AppError('Organizer account is awaiting administrator approval.', {
        statusCode: HTTP_STATUS.FORBIDDEN,
        code: ERROR_CODES.FORBIDDEN,
      })
    );
  }
  return next();
}
