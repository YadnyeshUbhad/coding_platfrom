"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.logAuditAction = void 0;
const pool_1 = require("../db/pool");
const logger_1 = require("../utils/logger");
const logAuditAction = (action, resourceType) => {
    return async (req, res, next) => {
        // We execute audit logs asynchronously so it does not block API response
        res.on('finish', async () => {
            try {
                if (res.statusCode >= 200 && res.statusCode < 300) {
                    const userId = req.user?.id || null;
                    const ipAddress = req.ip || req.socket.remoteAddress || null;
                    const userAgent = req.headers['user-agent'] || null;
                    const details = {
                        method: req.method,
                        path: req.originalUrl,
                        params: req.params,
                        query: req.query,
                        body: req.body ? { ...req.body, password: '[REDACTED]', currentPassword: '[REDACTED]', newPassword: '[REDACTED]' } : {},
                    };
                    await (0, pool_1.query)(`INSERT INTO audit_logs (user_id, action, resource_type, details, ip_address, user_agent)
             VALUES ($1, $2, $3, $4, $5, $6)`, [userId, action, resourceType || null, JSON.stringify(details), ipAddress, userAgent]);
                }
            }
            catch (error) {
                logger_1.logger.error('Failed to write audit log:', error);
            }
        });
        next();
    };
};
exports.logAuditAction = logAuditAction;
//# sourceMappingURL=auditLog.js.map