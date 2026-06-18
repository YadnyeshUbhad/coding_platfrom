"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = void 0;
const logger_1 = require("../utils/logger");
const errorHandler = (err, _req, res, _next) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || 'Internal Server Error';
    // Log 5xx errors with full stack trace
    if (status >= 500) {
        logger_1.logger.error(`[${status}] ${message}`, {
            stack: err.stack,
            code: err.code,
        });
    }
    // PostgreSQL unique-constraint violation (23505)
    if (err.code === '23505') {
        res.status(409).json({
            success: false,
            error: 'A record with the same unique value already exists.',
            code: 'DUPLICATE_ENTRY',
        });
        return;
    }
    // PostgreSQL foreign-key violation (23503)
    if (err.code === '23503') {
        res.status(400).json({
            success: false,
            error: 'Referenced resource does not exist.',
            code: 'FOREIGN_KEY_VIOLATION',
        });
        return;
    }
    // CORS errors
    if (message.startsWith('CORS policy')) {
        res.status(403).json({
            success: false,
            error: message,
            code: 'CORS_NOT_ALLOWED',
        });
        return;
    }
    res.status(status).json({
        success: false,
        error: message,
        code: err.code || 'INTERNAL_SERVER_ERROR',
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    });
};
exports.errorHandler = errorHandler;
//# sourceMappingURL=errorHandler.js.map