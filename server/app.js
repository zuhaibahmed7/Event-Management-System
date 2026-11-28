import cors from 'cors';
import express from 'express';
import { HTTP_STATUS } from './config/constants.js';
import { getEnvConfig } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';
import { adminRouter, metadataRouter, notificationRouter } from './routes/admin-routes.js';
import authRoutes from './routes/auth-routes.js';
import eventRoutes from './routes/event-routes.js';
import registrationRoutes from './routes/registration-routes.js';

/**
 * Builds and configures the Express application instance without binding a port.
 * Keeping app construction separate enables Supertest integration testing.
 * @returns {import('express').Express} Configured Express app.
 */
export function createApp() {
  const app = express();
  const env = getEnvConfig();

  app.use(cors({ origin: env.corsOrigin }));
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.status(HTTP_STATUS.OK).json({ status: 'ok', driver: env.dbDriver });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/events', eventRoutes);
  app.use('/api/registrations', registrationRoutes);
  app.use('/api/metadata', metadataRouter);
  app.use('/api/notifications', notificationRouter);
  app.use('/api/admin', adminRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
