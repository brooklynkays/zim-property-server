import 'dotenv/config';
import { createApp } from './app';
import { env } from './config/env';
import { pool } from './config/db';
import { logger } from './lib/logger';
import { scheduleExpireStaleListings } from './jobs/expireStaleListings';

const app = createApp();

const server = app.listen(env.PORT, () => {
  logger.info(`🚀 API listening on port ${env.PORT} [${env.NODE_ENV}]`);
  scheduleExpireStaleListings();
});

async function shutdown(signal: string) {
  logger.info(`${signal} received — shutting down gracefully`);
  server.close(async () => {
    await pool.end();
    logger.info('Closed out remaining connections');
    process.exit(0);
  });

  // Force-exit if graceful shutdown hangs (e.g. a stuck DB connection).
  setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10_000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

process.on('unhandledRejection', (reason) => {
  logger.error({ reason }, 'Unhandled promise rejection');
});
