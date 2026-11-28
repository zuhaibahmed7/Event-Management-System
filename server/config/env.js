import dotenv from 'dotenv';

dotenv.config();

const DEFAULT_DEV_SECRET = 'ems-local-dev-signing-key-change-in-prod';

/**
 * Reads runtime environment settings without hard-coding production secrets.
 * @returns {object} Normalized configuration object for the server.
 */
export function getEnvConfig() {
  return {
    nodeEnv: process.env.NODE_ENV || 'development',
    port: Number(process.env.PORT || 4000),
    corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    dbDriver: (process.env.DB_DRIVER || 'memory').toLowerCase(),
    dbHost: process.env.DB_HOST || '127.0.0.1',
    dbPort: Number(process.env.DB_PORT || 3306),
    dbUser: process.env.DB_USER || 'root',
    dbPassword: process.env.DB_PASSWORD || '',
    dbName: process.env.DB_NAME || 'campus_event_hub',
    authSecret: process.env.AUTH_SECRET || DEFAULT_DEV_SECRET,
    tokenTtlSeconds: Number(process.env.TOKEN_TTL_SECONDS || 86400),
    bcryptRounds: Number(process.env.BCRYPT_ROUNDS || 10),
  };
}
