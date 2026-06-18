import app from './app';
import { env } from './config/env';
import { testConnection } from './db/pool';
import { logger } from './utils/logger';
import { startScheduler } from './services/scheduler.service';

const PORT = env.PORT;

async function main(): Promise<void> {
  // 1. Verify database connectivity before starting
  logger.info('Checking database connection...');
  const connected = await testConnection();
  if (!connected) {
    logger.error('Failed to connect to database. Please check DATABASE_URL and ensure PostgreSQL is running.');
    process.exit(1);
  }
  logger.info('Database connection established successfully.');

  // 2. Start cron scheduler for scheduled question publications
  startScheduler();
  logger.info('Background scheduler started (checks every minute for scheduled publications).');

  // 3. Start HTTP server
  const server = app.listen(PORT, () => {
    logger.info(`============================================`);
    logger.info(` CRT Coding Practice Platform API`);
    logger.info(` Running on: http://localhost:${PORT}`);
    logger.info(` Environment: ${env.NODE_ENV}`);
    logger.info(` Health: http://localhost:${PORT}/health`);
    logger.info(`============================================`);
  });

  // ─── Graceful shutdown ───────────────────────────────────────────────────────
  const shutdown = (signal: string): void => {
    logger.info(`${signal} received. Shutting down gracefully...`);
    server.close(() => {
      logger.info('HTTP server closed. All connections drained.');
      process.exit(0);
    });

    // Force-kill if server doesn't close within 10 seconds
    setTimeout(() => {
      logger.error('Could not close connections in time. Forcing exit.');
      process.exit(1);
    }, 10_000);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  process.on('uncaughtException', (err: Error) => {
    logger.error('Uncaught Exception:', { message: err.message, stack: err.stack });
    shutdown('uncaughtException');
  });

  process.on('unhandledRejection', (reason: unknown) => {
    logger.error('Unhandled Promise Rejection:', reason);
    shutdown('unhandledRejection');
  });
}

main();
