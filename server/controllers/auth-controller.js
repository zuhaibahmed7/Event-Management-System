import { HTTP_STATUS } from '../config/constants.js';
import { validateLoginInput, validateSignupInput } from '../middleware/validation-middleware.js';
import { getUserProfile, loginUser, signupUser } from '../services/auth-service.js';

/**
 * Handles POST /api/auth/signup.
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} res - Express response.
 * @param {import('express').NextFunction} next - Error forwarding callback.
 */
export async function signup(req, res, next) {
  try {
    const input = validateSignupInput(req.body);
    const result = await signupUser(input);
    res.status(HTTP_STATUS.CREATED).json(result);
  } catch (err) {
    next(err);
  }
}

/**
 * Handles POST /api/auth/login.
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} res - Express response.
 * @param {import('express').NextFunction} next - Error forwarding callback.
 */
export async function login(req, res, next) {
  try {
    const credentials = validateLoginInput(req.body);
    const result = await loginUser(credentials);
    res.status(HTTP_STATUS.OK).json(result);
  } catch (err) {
    next(err);
  }
}

/**
 * Handles GET /api/auth/me.
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} res - Express response.
 * @param {import('express').NextFunction} next - Error forwarding callback.
 */
export async function getMe(req, res, next) {
  try {
    const profile = await getUserProfile(req.user.id);
    res.status(HTTP_STATUS.OK).json({ user: profile });
  } catch (err) {
    next(err);
  }
}
