import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

export const errorHandler = (
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  const status: number = err.status || err.statusCode || 500;
  const message: string = err.message || 'Internal Server Error';

  // Log 5xx errors with full stack trace
  if (status >= 500) {
    logger.error(`[${status}] ${message}`, {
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
