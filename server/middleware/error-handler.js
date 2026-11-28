import { ERROR_CODES, HTTP_STATUS } from '../config/constants.js';
import { AppError } from '../utils/app-error.js';

/**
 * Handles unmatched API routes with a structured 404 AppError.
 * @param {import('express').Request} req - Express request.
 * @param {import('express').Response} _res - Express response.
 * @param {import('express').NextFunction} next - Express next callback.
 */
export function notFoundHandler(req, _res, next) {
  next(
    new AppError(`Route ${req.method} ${req.originalUrl} not found.`, {
      statusCode: HTTP_STATUS.NOT_FOUND,
      code: ERROR_CODES.NOT_FOUND,
    })
  );
}

/**
 * Centralized Express error-handling middleware.
 * Returns a consistent JSON error envelope without exposing stack traces to clients.
 * @param {Error} err - Thrown or forwarded error instance.
 * @param {import('express').Request} _req - Express request.
 * @param {import('express').Response} res - Express response.
 * @param {import('express').NextFunction} _next - Express next callback.
 */
export function errorHandler(err, _req, res, _next) {
  const isAppError = err instanceof AppError || err?.isOperational;
  const statusCode = isAppError ? err.statusCode : HTTP_STATUS.INTERNAL_ERROR;
  const code = isAppError ? err.code : ERROR_CODES.INTERNAL_ERROR;
  const message = isAppError ? err.message : 'An unexpected internal error occurred.';

  const payload = {
    error: {
      code,
      message,
    },
  };

  if (isAppError && err.fieldErrors) {
    payload.error.fieldErrors = err.fieldErrors;
  }
  if (isAppError && err.meta) {
    payload.error.meta = err.meta;
  }

  res.status(statusCode).json(payload);
}
