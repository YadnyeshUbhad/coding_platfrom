import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from './auth';
import { query } from '../db/pool';
import { logger } from '../utils/logger';

export const logAuditAction = (action: string, resourceType?: string) => {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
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

          await query(
            `INSERT INTO audit_logs (user_id, action, resource_type, details, ip_address, user_agent)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [userId, action, resourceType || null, JSON.stringify(details), ipAddress, userAgent]
          );
        }
      } catch (error) {
        logger.error('Failed to write audit log:', error);
      }
    });
    next();
  };
};
