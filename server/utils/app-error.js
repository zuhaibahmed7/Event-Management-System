import { ERROR_CODES, HTTP_STATUS } from '../config/constants.js';

/**
 * Operational application error carrying HTTP status and machine-readable code.
 */
export class AppError extends Error {
  /**
   * Creates an operational AppError instance.
   * @param {string} message - User-safe error description.
   * @param {object} [options] - Optional error metadata.
   * @param {number} [options.statusCode=400] - HTTP status code.
   * @param {string} [options.code=ERROR_CODES.BUSINESS_RULE] - Machine-readable error code.
   * @param {object|null} [options.fieldErrors=null] - Per-field validation details.
   * @param {object|null} [options.meta=null] - Additional safe context (e.g., clash object).
   */
  constructor(
    message,
    {
      statusCode = HTTP_STATUS.BAD_REQUEST,
      code = ERROR_CODES.BUSINESS_RULE,
      fieldErrors = null,
      meta = null,
    } = {}
  ) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.fieldErrors = fieldErrors;
    this.meta = meta;
    this.isOperational = true;
  }
}
