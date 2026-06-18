"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.testConnection = exports.query = void 0;
const pg_1 = require("pg");
const env_1 = require("../config/env");
const logger_1 = require("../utils/logger");
const pool = new pg_1.Pool({
    connectionString: env_1.env.DATABASE_URL,
    ssl: env_1.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : undefined,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
});
const query = async (text, params) => {
    const start = Date.now();
    try {
        const res = await pool.query(text, params);
        const duration = Date.now() - start;
        logger_1.logger.debug('executed query', { text: text.substring(0, 80), duration, rows: res.rowCount });
        // Normalize rowCount so callers never receive null
        return { ...res, rowCount: res.rowCount ?? 0 };
    }
    catch (error) {
        logger_1.logger.error('database query error', { text: text.substring(0, 80), error });
        throw error;
    }
};
exports.query = query;
const testConnection = async () => {
    try {
        const res = await pool.query('SELECT NOW()');
        return (res.rowCount ?? 0) > 0;
    }
    catch (error) {
        logger_1.logger.error('Database connection test failed:', error);
        return false;
    }
};
exports.testConnection = testConnection;
exports.default = pool;
//# sourceMappingURL=pool.js.map