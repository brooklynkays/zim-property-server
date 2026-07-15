import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import pinoHttp from 'pino-http';
import { env } from './config/env';
import { logger } from './lib/logger';
import { generalLimiter } from './middleware/rateLimit';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { usersRouter } from './modules/users/users.routes';
import { listingsRouter } from './modules/listings/listings.routes';
import { favoritesRouter } from './modules/favorites/favorites.routes';
import { viewingRequestsRouter } from './modules/viewing-requests/viewingRequests.routes';
import { reportsRouter } from './modules/reports/reports.routes';
import { savedSearchesRouter } from './modules/saved-searches/savedSearches.routes';
import { notificationsRouter } from './modules/notifications/notifications.routes';
import { adminRouter } from './modules/admin/admin.routes';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.CLIENT_ORIGIN, credentials: true }));
  app.use(compression());
  app.use(express.json({ limit: '1mb' }));
  app.use(pinoHttp({ logger, autoLogging: env.NODE_ENV === 'production' }));
  app.use(generalLimiter);

  app.get('/health', (_req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

  app.use('/api/v1', usersRouter);
  app.use('/api/v1', listingsRouter);
  app.use('/api/v1', favoritesRouter);
  app.use('/api/v1', viewingRequestsRouter);
  app.use('/api/v1', reportsRouter);
  app.use('/api/v1', savedSearchesRouter);
  app.use('/api/v1', notificationsRouter);
  app.use('/api/v1', adminRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
