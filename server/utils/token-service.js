import crypto from 'crypto';
import { getEnvConfig } from '../config/env.js';

/**
 * Encodes an object to URL-safe base64.
 * @param {object} data - Plain object payload.
 * @returns {string} Base64url encoded string.
 */
function encodeBase64Url(data) {
  return Buffer.from(JSON.stringify(data)).toString('base64url');
}

/**
 * Signs an authentication payload using HMAC-SHA256.
 * @param {object} payload - Claims such as sub, role, email.
 * @returns {string} Signed bearer token string.
 */
export function signAuthToken(payload) {
  const env = getEnvConfig();
  const header = encodeBase64Url({ alg: 'HS256', typ: 'JWT' });
  const nowSec = Math.floor(Date.now() / 1000);
  const body = encodeBase64Url({
    ...payload,
    iat: nowSec,
    exp: nowSec + env.tokenTtlSeconds,
  });
  const signature = crypto
    .createHmac('sha256', env.authSecret)
    .update(`${header}.${body}`)
    .digest('base64url');
  return `${header}.${body}.${signature}`;
}

/**
 * Verifies a bearer token signature and expiration timestamp.
 * @param {string} token - Raw JWT-like token string.
 * @returns {object|null} Decoded claims or null if invalid/expired.
 */
export function verifyAuthToken(token) {
  if (!token || typeof token !== 'string') {
    return null;
  }
  const parts = token.split('.');
  if (parts.length !== 3) {
    return null;
  }
  const [header, body, sig] = parts;
  const env = getEnvConfig();
  const expectedSig = crypto
    .createHmac('sha256', env.authSecret)
    .update(`${header}.${body}`)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const claims = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!claims.exp || Math.floor(Date.now() / 1000) > claims.exp) {
      return null;
    }
    return claims;
  } catch {
    return null;
  }
}
