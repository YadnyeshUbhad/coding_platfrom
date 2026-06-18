"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = __importDefault(require("./app"));
const env_1 = require("./config/env");
const pool_1 = require("./db/pool");
const logger_1 = require("./utils/logger");
const scheduler_service_1 = require("./services/scheduler.service");
const PORT = env_1.env.PORT;
async function main() {
    // 1. Verify database connectivity before starting
    logger_1.logger.info('Checking database connection...');
    const connected = await (0, pool_1.testConnection)();
    if (!connected) {
        logger_1.logger.error('Failed to connect to database. Please check DATABASE_URL and ensure PostgreSQL is running.');
        process.exit(1);
    }
    logger_1.logger.info('Database connection established successfully.');
    // 2. Start cron scheduler for scheduled question publications
    (0, scheduler_service_1.startScheduler)();
    logger_1.logger.info('Background scheduler started (checks every minute for scheduled publications).');
    // 3. Start HTTP server
    const server = app_1.default.listen(PORT, () => {
        logger_1.logger.info(`============================================`);
        logger_1.logger.info(` CRT Coding Practice Platform API`);
        logger_1.logger.info(` Running on: http://localhost:${PORT}`);
        logger_1.logger.info(` Environment: ${env_1.env.NODE_ENV}`);
        logger_1.logger.info(` Health: http://localhost:${PORT}/health`);
        logger_1.logger.info(`============================================`);
    });
    // ─── Graceful shutdown ───────────────────────────────────────────────────────
    const shutdown = (signal) => {
        logger_1.logger.info(`${signal} received. Shutting down gracefully...`);
        server.close(() => {
            logger_1.logger.info('HTTP server closed. All connections drained.');
            process.exit(0);
        });
        // Force-kill if server doesn't close within 10 seconds
        setTimeout(() => {
            logger_1.logger.error('Could not close connections in time. Forcing exit.');
            process.exit(1);
        }, 10000);
    };
    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('uncaughtException', (err) => {
        logger_1.logger.error('Uncaught Exception:', { message: err.message, stack: err.stack });
        shutdown('uncaughtException');
    });
    process.on('unhandledRejection', (reason) => {
        logger_1.logger.error('Unhandled Promise Rejection:', reason);
        shutdown('unhandledRejection');
    });
}
main();
//# sourceMappingURL=index.js.map