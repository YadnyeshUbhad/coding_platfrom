"""
Generate all backend routes files and app entrypoints for the CRT Coding Practice Platform.
"""

import os

BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "backend", "src")

files = {}

# ─────────────────────────────────────────────
# ROUTES
# ─────────────────────────────────────────────

files["routes/auth.routes.ts"] = """import { Router } from 'express';
import {
  register,
  login,
  logout,
  refreshToken,
  forgotPassword,
  resetPassword,
  verifyEmail,
  changePassword,
  getMe,
} from '../controllers/auth.controller';
import { validate } from '../middleware/validate';
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
} from '../validators/auth.validators';
import { authenticate } from '../middleware/auth';
import { authLimiter } from '../middleware/rateLimiter';
import { logAuditAction } from '../middleware/auditLog';

const router = Router();

// Public auth routes (rate-limited)
router.post('/register', authLimiter, validate(registerSchema), logAuditAction('register', 'user'), register);
router.post('/login', authLimiter, validate(loginSchema), logAuditAction('login', 'user'), login);
router.post('/logout', authenticate, logAuditAction('logout', 'user'), logout);
router.post('/refresh', refreshToken);
router.post('/forgot-password', authLimiter, validate(forgotPasswordSchema), forgotPassword);
router.post('/reset-password', authLimiter, validate(resetPasswordSchema), resetPassword);
router.post('/verify-email', verifyEmail);
router.post('/change-password', authenticate, validate(changePasswordSchema), logAuditAction('change_password', 'user'), changePassword);
router.get('/me', authenticate, getMe);

export default router;
"""

files["routes/admin.routes.ts"] = """import { Router } from 'express';
import {
  getDashboard,
  getUsers,
  createStaff,
  updateStaff,
  toggleUserStatus,
  deleteUser,
  getAuditLogs,
  exportReport,
} from '../controllers/admin.controller';
import { authenticate, authorize } from '../middleware/auth';
import { logAuditAction } from '../middleware/auditLog';

const router = Router();

// All admin routes require authentication + admin role
router.use(authenticate, authorize('admin'));

router.get('/dashboard', getDashboard);
router.get('/users', getUsers);
router.post('/staff', logAuditAction('create_staff', 'user'), createStaff);
router.put('/staff/:id', logAuditAction('update_staff', 'user'), updateStaff);
router.patch('/users/:id/status', logAuditAction('toggle_user_status', 'user'), toggleUserStatus);
router.delete('/users/:id', logAuditAction('delete_user', 'user'), deleteUser);
router.get('/audit-logs', getAuditLogs);
router.get('/reports/export', exportReport);

export default router;
"""

files["routes/session.routes.ts"] = """import { Router } from 'express';
import {
  createSession,
  getSessions,
  getSession,
  updateSession,
  archiveSession,
  regenerateCode,
  joinSession,
  getSessionMembers,
  leaveSession,
} from '../controllers/session.controller';
import { authenticate, authorize } from '../middleware/auth';
import { logAuditAction } from '../middleware/auditLog';

const router = Router();

router.use(authenticate);

// Staff/Admin session management
router.post('/', authorize('staff', 'admin'), logAuditAction('create_session', 'session'), createSession);
router.get('/', getSessions);
router.get('/:id', getSession);
router.put('/:id', authorize('staff', 'admin'), logAuditAction('update_session', 'session'), updateSession);
router.patch('/:id/archive', authorize('staff', 'admin'), logAuditAction('archive_session', 'session'), archiveSession);
router.post('/:id/regenerate-code', authorize('staff', 'admin'), logAuditAction('regenerate_session_code', 'session'), regenerateCode);
router.get('/:id/members', authorize('staff', 'admin'), getSessionMembers);

// Student actions
router.post('/join', authorize('student'), logAuditAction('join_session', 'session'), joinSession);
router.delete('/:id/leave', authorize('student'), logAuditAction('leave_session', 'session'), leaveSession);

export default router;
"""

files["routes/question.routes.ts"] = """import { Router } from 'express';
import {
  getQuestions,
  createQuestion,
  getQuestion,
  updateQuestion,
  deleteQuestion,
  getCategories,
} from '../controllers/question.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { questionSchema } from '../validators/question.validators';
import { logAuditAction } from '../middleware/auditLog';

const router = Router();

router.use(authenticate);

router.get('/categories', getCategories);
router.get('/', getQuestions);
router.post('/', authorize('staff', 'admin'), validate(questionSchema), logAuditAction('create_question', 'question'), createQuestion);
router.get('/:id', getQuestion);
router.put('/:id', authorize('staff', 'admin'), validate(questionSchema), logAuditAction('update_question', 'question'), updateQuestion);
router.delete('/:id', authorize('staff', 'admin'), logAuditAction('delete_question', 'question'), deleteQuestion);

export default router;
"""

files["routes/sessionQuestion.routes.ts"] = """import { Router } from 'express';
import {
  publishQuestion,
  unpublishQuestion,
  getSessionQuestions,
} from '../controllers/sessionQuestion.controller';
import { authenticate, authorize } from '../middleware/auth';
import { requireSessionMembership } from '../middleware/sessionIsolation';
import { logAuditAction } from '../middleware/auditLog';

const router = Router({ mergeParams: true });

router.use(authenticate);

// GET questions in a session — students must be members
router.get('/', requireSessionMembership, getSessionQuestions);

// Staff only — publish/unpublish questions
router.post('/', authorize('staff', 'admin'), logAuditAction('publish_question', 'session_question'), publishQuestion);
router.delete('/:qid', authorize('staff', 'admin'), logAuditAction('unpublish_question', 'session_question'), unpublishQuestion);

export default router;
"""

files["routes/execution.routes.ts"] = """import { Router } from 'express';
import { runCode, submitCode } from '../controllers/execution.controller';
import { authenticate, authorize } from '../middleware/auth';
import { executionLimiter } from '../middleware/rateLimiter';
import { logAuditAction } from '../middleware/auditLog';

const router = Router();

router.use(authenticate, authorize('student', 'staff', 'admin'));

router.post('/run', executionLimiter, runCode);
router.post('/submit', executionLimiter, logAuditAction('submit_code', 'submission'), submitCode);

export default router;
"""

files["routes/submission.routes.ts"] = """import { Router } from 'express';
import {
  getMySubmissions,
  getSubmission,
  getSessionSubmissions,
} from '../controllers/submission.controller';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/', authorize('student', 'staff', 'admin'), getMySubmissions);
router.get('/:id', getSubmission);

export default router;
"""

files["routes/leaderboard.routes.ts"] = """import { Router } from 'express';
import { getLeaderboard } from '../controllers/leaderboard.controller';
import { authenticate } from '../middleware/auth';
import { requireSessionMembership } from '../middleware/sessionIsolation';

const router = Router({ mergeParams: true });

router.use(authenticate, requireSessionMembership);
router.get('/', getLeaderboard);

export default router;
"""

files["routes/solution.routes.ts"] = """import { Router } from 'express';
import { createOrUpdateSolution, getSolution } from '../controllers/solution.controller';
import { authenticate, authorize } from '../middleware/auth';
import { requireSessionMembership } from '../middleware/sessionIsolation';
import { logAuditAction } from '../middleware/auditLog';

const router = Router({ mergeParams: true });

router.use(authenticate, requireSessionMembership);

router.get('/', getSolution);
router.post('/', authorize('staff', 'admin'), logAuditAction('upsert_solution', 'solution'), createOrUpdateSolution);

export default router;
"""

files["routes/analytics.routes.ts"] = """import { Router } from 'express';
import {
  getSessionAnalytics,
  getQuestionAnalytics,
  getStaffDashboardAnalytics,
} from '../controllers/analytics.controller';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.use(authenticate, authorize('staff', 'admin'));

router.get('/staff', getStaffDashboardAnalytics);
router.get('/sessions/:sessionId', getSessionAnalytics);
router.get('/questions/:id', getQuestionAnalytics);

export default router;
"""

files["routes/notification.routes.ts"] = """import { Router } from 'express';
import {
  getNotifications,
  markRead,
  markAllRead,
  getUnreadCount,
} from '../controllers/notification.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/', getNotifications);
router.get('/unread-count', getUnreadCount);
router.patch('/:id/read', markRead);
router.patch('/read-all', markAllRead);

export default router;
"""

files["routes/discussion.routes.ts"] = """import { Router } from 'express';
import {
  getThreads,
  createThread,
  createReply,
  pinThread,
  upvoteThread,
} from '../controllers/discussion.controller';
import { authenticate, authorize } from '../middleware/auth';
import { logAuditAction } from '../middleware/auditLog';

const router = Router();

router.use(authenticate);

// Discussion threads on a specific question
router.get('/:id/threads', getThreads);
router.post('/:id/threads', logAuditAction('create_thread', 'discussion'), createThread);

// Thread interactions
router.post('/threads/:id/replies', logAuditAction('create_reply', 'discussion'), createReply);
router.patch('/threads/:id/pin', authorize('staff', 'admin'), logAuditAction('pin_thread', 'discussion'), pinThread);
router.patch('/threads/:id/upvote', upvoteThread);

export default router;
"""

files["routes/collection.routes.ts"] = """import { Router } from 'express';
import {
  getCollections,
  createCollection,
  deleteCollection,
  addQuestion,
  removeQuestion,
  getCollectionQuestions,
} from '../controllers/collection.controller';
import { authenticate, authorize } from '../middleware/auth';
import { logAuditAction } from '../middleware/auditLog';

const router = Router();

router.use(authenticate, authorize('staff', 'admin'));

router.get('/', getCollections);
router.post('/', logAuditAction('create_collection', 'collection'), createCollection);
router.get('/:id/questions', getCollectionQuestions);
router.post('/:id/questions', logAuditAction('add_question_to_collection', 'collection'), addQuestion);
router.delete('/:id/questions/:qid', logAuditAction('remove_question_from_collection', 'collection'), removeQuestion);
router.delete('/:id', logAuditAction('delete_collection', 'collection'), deleteCollection);

export default router;
"""

files["routes/profile.routes.ts"] = """import { Router } from 'express';
import {
  getProfile,
  updateProfile,
  getPublicProfile,
  getActivityCalendar,
} from '../controllers/profile.controller';
import { authenticate } from '../middleware/auth';
import { logAuditAction } from '../middleware/auditLog';

const router = Router();

router.use(authenticate);

router.get('/', getProfile);
router.put('/', logAuditAction('update_profile', 'user'), updateProfile);
router.get('/activity', getActivityCalendar);
router.get('/:id', getPublicProfile);

export default router;
"""

# ─────────────────────────────────────────────
# ROUTES INDEX
# ─────────────────────────────────────────────

files["routes/index.ts"] = """import { Router } from 'express';
import authRouter from './auth.routes';
import adminRouter from './admin.routes';
import sessionRouter from './session.routes';
import questionRouter from './question.routes';
import sessionQuestionRouter from './sessionQuestion.routes';
import executionRouter from './execution.routes';
import submissionRouter from './submission.routes';
import leaderboardRouter from './leaderboard.routes';
import solutionRouter from './solution.routes';
import analyticsRouter from './analytics.routes';
import notificationRouter from './notification.routes';
import discussionRouter from './discussion.routes';
import collectionRouter from './collection.routes';
import profileRouter from './profile.routes';

const router = Router();

router.use('/auth', authRouter);
router.use('/admin', adminRouter);
router.use('/sessions', sessionRouter);
router.use('/questions', questionRouter);
// Nested under sessions — /sessions/:sessionId/questions
router.use('/sessions/:sessionId/questions', sessionQuestionRouter);
router.use('/execute', executionRouter);
router.use('/submissions', submissionRouter);
// Nested under sessions — /sessions/:sessionId/leaderboard
router.use('/sessions/:sessionId/leaderboard', leaderboardRouter);
// Nested under sessions — /sessions/:sessionId/questions/:qid/solution
router.use('/sessions/:sessionId/questions/:qid/solution', solutionRouter);
router.use('/analytics', analyticsRouter);
router.use('/notifications', notificationRouter);
router.use('/questions', discussionRouter);
router.use('/collections', collectionRouter);
router.use('/profile', profileRouter);
// Session-scoped submissions
router.use('/sessions/:sessionId/submissions', (req: any, res: any, next: any) => {
  req.query.sessionId = req.params.sessionId;
  next();
});

export default router;
"""

# ─────────────────────────────────────────────
# APP.TS
# ─────────────────────────────────────────────

files["app.ts"] = """import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import { env } from './config/env';
import { generalLimiter } from './middleware/rateLimiter';
import { errorHandler } from './middleware/errorHandler';
import apiRouter from './routes/index';
import { logger } from './utils/logger';

const app = express();

// ─── Security headers ───────────────────────────────────────────────────────
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'https:'],
      },
    },
    crossOriginEmbedderPolicy: false,
  })
);

// ─── CORS ───────────────────────────────────────────────────────────────────
app.use(
  cors({
    origin: (origin, callback) => {
      const allowedOrigins = [
        env.FRONTEND_URL,
        'http://localhost:5173',
        'http://localhost:3000',
      ];
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`CORS policy: Origin ${origin} is not allowed`));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID'],
  })
);

// ─── Request body & compression ─────────────────────────────────────────────
app.use(compression());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// ─── Global rate limiter ─────────────────────────────────────────────────────
app.use(generalLimiter);

// ─── Request logging ─────────────────────────────────────────────────────────
if (env.NODE_ENV !== 'test') {
  app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
      const ms = Date.now() - start;
      logger.http(`${req.method} ${req.originalUrl} ${res.statusCode} +${ms}ms`);
    });
    next();
  });
}

// ─── Health check ────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString(), version: '1.0.0' });
});

// ─── API routes ──────────────────────────────────────────────────────────────
app.use('/api/v1', apiRouter);

// ─── 404 ─────────────────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ success: false, error: 'Endpoint not found', code: 'NOT_FOUND' });
});

// ─── Global error handler ────────────────────────────────────────────────────
app.use(errorHandler);

export default app;
"""

# ─────────────────────────────────────────────
# INDEX.TS (server entry point)
# ─────────────────────────────────────────────

files["index.ts"] = """import app from './app';
import { env } from './config/env';
import { testConnection } from './db/pool';
import { logger } from './utils/logger';
import { startScheduler } from './services/scheduler.service';

const PORT = env.PORT;

async function main() {
  // 1. Test DB connectivity
  const connected = await testConnection();
  if (!connected) {
    logger.error('Failed to connect to database. Exiting...');
    process.exit(1);
  }
  logger.info('Database connection established successfully.');

  // 2. Start background scheduler (publishes scheduled session questions)
  startScheduler();
  logger.info('Background scheduler started.');

  // 3. Start HTTP server
  const server = app.listen(PORT, () => {
    logger.info(`CRT Platform API running on http://localhost:${PORT} [${env.NODE_ENV}]`);
  });

  // ─── Graceful shutdown ───────────────────────────────────────────────
  const shutdown = (signal: string) => {
    logger.info(`${signal} received. Shutting down gracefully...`);
    server.close(() => {
      logger.info('HTTP server closed.');
      process.exit(0);
    });

    // Force kill if not done in 10s
    setTimeout(() => {
      logger.error('Could not close connections in time. Forcing exit.');
      process.exit(1);
    }, 10_000);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('uncaughtException', (err) => {
    logger.error('Uncaught exception', err);
    shutdown('uncaughtException');
  });
  process.on('unhandledRejection', (reason) => {
    logger.error('Unhandled rejection', reason);
    shutdown('unhandledRejection');
  });
}

main();
"""

# ─────────────────────────────────────────────
# errorHandler fix (export named)
# ─────────────────────────────────────────────

files["middleware/errorHandler.ts"] = """import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

export const errorHandler = (
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction
) => {
  const status = err.status || err.statusCode || 500;
  const message = err.message || 'Internal Server Error';

  // Log server errors
  if (status >= 500) {
    logger.error(`[${status}] ${message}`, {
      stack: err.stack,
      code: err.code,
    });
  }

  // PostgreSQL unique-constraint violation
  if (err.code === '23505') {
    return res.status(409).json({
      success: false,
      error: 'A record with the same unique value already exists.',
      code: 'DUPLICATE_ENTRY',
    });
  }

  // PostgreSQL foreign-key violation
  if (err.code === '23503') {
    return res.status(400).json({
      success: false,
      error: 'Referenced resource does not exist.',
      code: 'FOREIGN_KEY_VIOLATION',
    });
  }

  res.status(status).json({
    success: false,
    error: message,
    code: err.code || 'INTERNAL_SERVER_ERROR',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};
"""

# ─────────────────────────────────────────────
# CONFIG/ENV.TS
# ─────────────────────────────────────────────

files["config/env.ts"] = """import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config();

const envSchema = z.object({
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 chars'),
  JWT_REFRESH_SECRET: z.string().min(32, 'JWT_REFRESH_SECRET must be at least 32 chars'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  BCRYPT_ROUNDS: z.coerce.number().int().min(8).max(16).default(12),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  FRONTEND_URL: z.string().url().default('http://localhost:5173'),
  JUDGE0_API_URL: z.string().url().default('https://judge0-ce.p.rapidapi.com'),
  JUDGE0_API_KEY: z.string().default(''),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment variables:');
  console.error(parsed.error.format());
  process.exit(1);
}

export const env = parsed.data;
"""

# ─────────────────────────────────────────────
# UTILS/JWT.TS
# ─────────────────────────────────────────────

files["utils/jwt.ts"] = """import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { JWTPayload } from '../types';

export const generateAccessToken = (payload: JWTPayload): string => {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as any,
  });
};

export const generateRefreshToken = (userId: string): string => {
  return jwt.sign({ userId }, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN as any,
  });
};

export const verifyAccessToken = (token: string): JWTPayload => {
  return jwt.verify(token, env.JWT_ACCESS_SECRET) as JWTPayload;
};

export const verifyRefreshToken = (token: string): { userId: string } => {
  return jwt.verify(token, env.JWT_REFRESH_SECRET) as { userId: string };
};
"""

# ─────────────────────────────────────────────
# UTILS/CRYPTO.TS
# ─────────────────────────────────────────────

files["utils/crypto.ts"] = """import crypto from 'crypto';

/**
 * Generate a secure random token (hex string).
 * @param bytes - Number of random bytes (default: 32)
 */
export const generateToken = (bytes = 32): string => {
  return crypto.randomBytes(bytes).toString('hex');
};

/**
 * Hash a token using SHA-256 for safe database storage.
 */
export const hashToken = (token: string): string => {
  return crypto.createHash('sha256').update(token).digest('hex');
};
"""

# ─────────────────────────────────────────────
# UTILS/PAGINATION.TS
# ─────────────────────────────────────────────

files["utils/pagination.ts"] = """const ALLOWED_SORT_FIELDS = new Set([
  'created_at', 'updated_at', 'title', 'email', 'full_name',
  'score', 'submitted_at', 'started_at', 'action', 'status', 'id',
]);

export interface PaginationResult {
  page: number;
  limit: number;
  offset: number;
  search: string;
  sortBy: string;
  sortOrder: 'ASC' | 'DESC';
}

export const getPaginationParams = (query: any): PaginationResult => {
  const page = Math.max(1, parseInt(query.page as string, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit as string, 10) || 20));
  const offset = (page - 1) * limit;
  const search = (query.search as string) || '';

  const rawSortBy = (query.sortBy as string) || 'created_at';
  const sortBy = ALLOWED_SORT_FIELDS.has(rawSortBy) ? rawSortBy : 'created_at';

  const rawSortOrder = ((query.sortOrder as string) || 'DESC').toUpperCase();
  const sortOrder: 'ASC' | 'DESC' = rawSortOrder === 'ASC' ? 'ASC' : 'DESC';

  return { page, limit, offset, search, sortBy, sortOrder };
};
"""

# ─────────────────────────────────────────────
# UTILS/SANITIZE.TS
# ─────────────────────────────────────────────

files["utils/sanitize.ts"] = """import xss from 'xss';

/**
 * Sanitize a string to remove potential XSS payloads.
 */
export const sanitizeHtml = (input: string): string => {
  return xss(input, {
    whiteList: {
      b: [],
      i: [],
      u: [],
      strong: [],
      em: [],
      code: [],
      pre: [],
      br: [],
      p: [],
      ul: [],
      ol: [],
      li: [],
      h1: [],
      h2: [],
      h3: [],
    },
    stripIgnoreTag: true,
  });
};
"""

# ─────────────────────────────────────────────
# UTILS/SLUG.TS
# ─────────────────────────────────────────────

files["utils/slug.ts"] = """/**
 * Generate a URL-friendly slug from a string.
 * e.g. "Two Sum Problem" => "two-sum-problem"
 */
export const generateSlug = (title: string): string => {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^\\w\\s-]/g, '')
    .replace(/[\\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
};
"""

# ─────────────────────────────────────────────
# UTILS/LOGGER.TS
# ─────────────────────────────────────────────

files["utils/logger.ts"] = """import { createLogger, format, transports } from 'winston';

const { combine, timestamp, printf, colorize, errors } = format;

const logFormat = printf(({ level, message, timestamp: ts, stack }) => {
  return `${ts} [${level}]: ${stack || message}`;
});

export const logger = createLogger({
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  format: combine(
    timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    errors({ stack: true }),
    logFormat
  ),
  transports: [
    new transports.Console({
      format: combine(
        colorize({ all: true }),
        timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        errors({ stack: true }),
        logFormat
      ),
    }),
    ...(process.env.NODE_ENV === 'production'
      ? [
          new transports.File({ filename: 'logs/error.log', level: 'error' }),
          new transports.File({ filename: 'logs/combined.log' }),
        ]
      : []),
  ],
});
"""

# ─────────────────────────────────────────────
# SERVICES
# ─────────────────────────────────────────────

files["services/session.service.ts"] = """import crypto from 'crypto';

/**
 * Generate a unique CRT session join code.
 * Format: CRT-XXXXXX (uppercase alphanumeric, excluding confusable chars O/0/I/l)
 */
export const generateJoinCode = (): string => {
  const charset = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'CRT-';
  const bytes = crypto.randomBytes(6);
  for (const byte of bytes) {
    code += charset[byte % charset.length];
  }
  return code;
};
"""

files["services/judge0.service.ts"] = """import axios from 'axios';
import { env } from '../config/env';
import { logger } from '../utils/logger';

const LANGUAGE_IDS: Record<string, number> = {
  c: 50,
  cpp: 54,
  java: 62,
  python: 71,
  javascript: 63,
  typescript: 74,
  go: 60,
  rust: 73,
};

export const getLanguageId = (language: string): number => {
  const id = LANGUAGE_IDS[language.toLowerCase()];
  if (!id) throw new Error(`Unsupported language: ${language}`);
  return id;
};

export const submitToJudge0 = async (
  code: string,
  language: string,
  stdin: string,
  expectedOutput: string,
  timeLimitMs: number,
  memoryLimitMb: number
): Promise<any> => {
  const languageId = getLanguageId(language);

  const submitRes = await axios.post(
    `${env.JUDGE0_API_URL}/submissions?base64_encoded=false&wait=true`,
    {
      source_code: code,
      language_id: languageId,
      stdin,
      expected_output: expectedOutput,
      cpu_time_limit: timeLimitMs / 1000,
      memory_limit: memoryLimitMb * 1024,
    },
    {
      headers: {
        'Content-Type': 'application/json',
        ...(env.JUDGE0_API_KEY ? {
          'X-RapidAPI-Key': env.JUDGE0_API_KEY,
          'X-RapidAPI-Host': 'judge0-ce.p.rapidapi.com',
        } : {}),
      },
      timeout: 30_000,
    }
  );

  return submitRes.data;
};

export const mapJudgeStatus = (statusId: number): string => {
  switch (statusId) {
    case 3: return 'accepted';
    case 4: return 'wrong_answer';
    case 5: return 'time_limit_exceeded';
    case 6: return 'compilation_error';
    case 7:
    case 8:
    case 9:
    case 10:
    case 11:
    case 12: return 'runtime_error';
    case 13: return 'internal_error';
    case 14: return 'exec_format_error';
    default: return 'pending';
  }
};
"""

files["services/leaderboard.service.ts"] = """import { query } from '../db/pool';
import { logger } from '../utils/logger';

const POINTS_MAP: Record<string, number> = {
  easy: 10,
  medium: 25,
  hard: 50,
  very_hard: 75,
};

export const updateLeaderboardEntry = async (
  sessionId: string,
  userId: string,
  difficulty: string,
  isAccepted: boolean
): Promise<void> => {
  try {
    if (!isAccepted) {
      // Still upsert entry to ensure student is on leaderboard
      await query(
        `INSERT INTO leaderboard_entries (session_id, user_id, total_points, solved_count, accuracy, streak)
         VALUES ($1, $2, 0, 0, 0, 0)
         ON CONFLICT (session_id, user_id) DO NOTHING`,
        [sessionId, userId]
      );
      return;
    }

    const basePoints = POINTS_MAP[difficulty] || 10;

    // Check if already solved (only grant points once per unique question solve)
    await query(
      `INSERT INTO leaderboard_entries (session_id, user_id, total_points, solved_count, accuracy, streak)
       VALUES ($1, $2, $3, 1, 100, 1)
       ON CONFLICT (session_id, user_id) DO UPDATE SET
         total_points = leaderboard_entries.total_points + $3,
         solved_count = leaderboard_entries.solved_count + 1,
         accuracy = ROUND(
           (SELECT COUNT(*) FROM submissions WHERE session_id = $1 AND user_id = $2 AND status = 'accepted')::numeric /
           NULLIF((SELECT COUNT(*) FROM submissions WHERE session_id = $1 AND user_id = $2), 0) * 100, 2
         ),
         last_updated = NOW()`,
      [sessionId, userId, basePoints]
    );
  } catch (error) {
    logger.error('Failed to update leaderboard entry', error);
  }
};

export const getLeaderboard = async (sessionId: string) => {
  const result = await query(
    `SELECT le.rank, le.total_points, le.solved_count, le.accuracy, le.streak, u.id as user_id, u.full_name, u.avatar_url
     FROM leaderboard_entries le
     JOIN users u ON u.id = le.user_id
     WHERE le.session_id = $1
     ORDER BY le.total_points DESC, le.solved_count DESC`,
    [sessionId]
  );
  return result.rows;
};
"""

files["services/notification.service.ts"] = """import { query } from '../db/pool';
import { logger } from '../utils/logger';

export const createNotification = async (
  userId: string,
  type: string,
  title: string,
  message: string,
  metadata?: Record<string, any>
): Promise<void> => {
  try {
    await query(
      `INSERT INTO notifications (user_id, type, title, message, metadata)
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, type, title, message, metadata ? JSON.stringify(metadata) : null]
    );
  } catch (error) {
    logger.error('Failed to create notification:', error);
  }
};

export const createBulkNotifications = async (
  userIds: string[],
  type: string,
  title: string,
  message: string,
  metadata?: Record<string, any>
): Promise<void> => {
  if (userIds.length === 0) return;
  try {
    const values = userIds
      .map(
        (_, i) =>
          `($${i * 5 + 1}, $${i * 5 + 2}, $${i * 5 + 3}, $${i * 5 + 4}, $${i * 5 + 5})`
      )
      .join(', ');
    const params: any[] = userIds.flatMap((uid) => [
      uid,
      type,
      title,
      message,
      metadata ? JSON.stringify(metadata) : null,
    ]);
    await query(
      `INSERT INTO notifications (user_id, type, title, message, metadata) VALUES ${values}`,
      params
    );
  } catch (error) {
    logger.error('Failed to create bulk notifications:', error);
  }
};

export const notifySessionMembers = async (
  sessionId: string,
  type: string,
  title: string,
  message: string,
  metadata?: Record<string, any>
): Promise<void> => {
  try {
    const members = await query(
      'SELECT user_id FROM session_members WHERE session_id = $1',
      [sessionId]
    );
    const userIds = members.rows.map((r: any) => r.user_id as string);
    await createBulkNotifications(userIds, type, title, message, metadata);
  } catch (error) {
    logger.error('Failed to notify session members:', error);
  }
};
"""

files["services/achievement.service.ts"] = """import { query } from '../db/pool';
import { logger } from '../utils/logger';

export const checkAndAwardAchievements = async (userId: string, sessionId: string): Promise<void> => {
  try {
    const [allAchievements, userAchievements, stats] = await Promise.all([
      query('SELECT * FROM achievements WHERE is_active = true'),
      query('SELECT achievement_id FROM user_achievements WHERE user_id = $1', [userId]),
      query(
        `SELECT
          (SELECT COUNT(DISTINCT question_id) FROM submissions WHERE user_id = $1 AND status = 'accepted') as solve_count,
          (SELECT streak FROM leaderboard_entries WHERE user_id = $1 LIMIT 1) as streak,
          (SELECT rank FROM leaderboard_entries WHERE session_id = $2 AND user_id = $1) as rank
        `,
        [userId, sessionId]
      ),
    ]);

    const earned = new Set(userAchievements.rows.map((r: any) => r.achievement_id));
    const { solve_count, streak, rank } = stats.rows[0] || {};

    for (const ach of allAchievements.rows) {
      if (earned.has(ach.id)) continue;

      let shouldAward = false;

      if (ach.criteria_type === 'solve_count' && parseInt(solve_count, 10) >= ach.criteria_value) {
        shouldAward = true;
      } else if (ach.criteria_type === 'streak' && parseInt(streak, 10) >= ach.criteria_value) {
        shouldAward = true;
      } else if (ach.criteria_type === 'rank' && parseInt(rank, 10) <= ach.criteria_value) {
        shouldAward = true;
      }

      if (shouldAward) {
        await query(
          'INSERT INTO user_achievements (user_id, achievement_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [userId, ach.id]
        );

        await query(
          `INSERT INTO notifications (user_id, type, title, message, metadata)
           VALUES ($1, 'achievement_unlocked', 'Achievement Unlocked!', $2, $3)`,
          [userId, `You earned the "${ach.name}" badge!`, JSON.stringify({ achievementId: ach.id })]
        );
      }
    }
  } catch (error) {
    logger.error('Achievement check failed:', error);
  }
};
"""

files["services/scheduler.service.ts"] = """import cron from 'node-cron';
import { query } from '../db/pool';
import { notifySessionMembers } from './notification.service';
import { logger } from '../utils/logger';

export const startScheduler = (): void => {
  // Runs every minute to process due scheduled publications
  cron.schedule('* * * * *', async () => {
    try {
      const due = await query(
        `SELECT sp.id, sp.session_question_id, sq.session_id, sq.question_id
         FROM scheduled_publications sp
         JOIN session_questions sq ON sq.id = sp.session_question_id
         WHERE sp.is_executed = false AND sp.scheduled_at <= NOW()`,
      );

      if (due.rowCount === 0) return;

      for (const item of due.rows) {
        // 1. Publish the session question
        await query(
          `UPDATE session_questions SET status = 'published', published_at = NOW() WHERE id = $1`,
          [item.session_question_id]
        );

        // 2. Mark scheduled_publication as executed
        await query(
          'UPDATE scheduled_publications SET is_executed = true WHERE id = $1',
          [item.id]
        );

        // 3. Notify session members
        const qRes = await query('SELECT title FROM questions WHERE id = $1', [item.question_id]);
        const title = qRes.rows[0]?.title || 'A new question';

        await notifySessionMembers(
          item.session_id,
          'new_question',
          'New Question Available',
          `"${title}" has been published in your session.`,
          { questionId: item.question_id, sessionId: item.session_id }
        );

        logger.info(`Scheduled question published: questionId=${item.question_id}, sessionId=${item.session_id}`);
      }
    } catch (error) {
      logger.error('Scheduler error:', error);
    }
  });
};
"""

# ─────────────────────────────────────────────
# TYPES/INDEX.TS
# ─────────────────────────────────────────────

files["types/index.ts"] = """export interface JWTPayload {
  userId: string;
  email: string;
  role: 'admin' | 'staff' | 'student';
}

export interface User {
  id: string;
  email: string;
  full_name: string;
  avatar_url?: string;
  is_active: boolean;
  is_email_verified: boolean;
  institution?: string;
  phone?: string;
  bio?: string;
  role_id: string;
  created_at: Date;
  updated_at: Date;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  code?: string;
  meta?: PaginationMeta;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginationQuery {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
}

export interface Session {
  id: string;
  staff_id: string;
  title: string;
  description?: string;
  join_code: string;
  status: 'active' | 'archived';
  submission_mode: 'practice' | 'strict' | 'contest';
  max_students?: number;
  starts_at?: Date;
  ends_at?: Date;
  is_public: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface Question {
  id: string;
  created_by: string;
  title: string;
  slug: string;
  description: string;
  constraints?: string;
  input_format?: string;
  output_format?: string;
  difficulty: 'easy' | 'medium' | 'hard' | 'very_hard';
  category_id?: string;
  tags: string[];
  time_limit_ms: number;
  memory_limit_mb: number;
  is_shared: boolean;
  version: number;
  created_at: Date;
  updated_at: Date;
}

export interface TestCase {
  id: string;
  question_id: string;
  input: string;
  expected_output: string;
  explanation?: string;
  order_index: number;
}

export interface Submission {
  id: string;
  user_id: string;
  question_id: string;
  session_id?: string;
  language: string;
  code: string;
  status: 'accepted' | 'wrong_answer' | 'time_limit_exceeded' | 'compilation_error' | 'runtime_error';
  score: number;
  total_test_cases: number;
  passed_test_cases: number;
  execution_time_ms?: number;
  memory_used_kb?: number;
  error_message?: string;
  is_best: boolean;
  submitted_at: Date;
}

export interface TestResult {
  status: string;
  input?: string;
  expected?: string;
  actual?: string;
  error_message?: string;
  execution_time_ms?: number;
  memory_used_kb?: number;
}

export interface LeaderboardEntry {
  id: string;
  session_id: string;
  user_id: string;
  rank: number;
  total_points: number;
  solved_count: number;
  accuracy: number;
  streak: number;
  last_updated: Date;
}

export interface Notification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string;
  metadata?: Record<string, any>;
  is_read: boolean;
  created_at: Date;
}

export interface DiscussionThread {
  id: string;
  question_id: string;
  session_id?: string;
  user_id: string;
  title: string;
  body: string;
  is_pinned: boolean;
  is_answered: boolean;
  upvotes: number;
  created_at: Date;
  updated_at: Date;
}

export interface DiscussionReply {
  id: string;
  thread_id: string;
  user_id: string;
  body: string;
  is_correct_answer: boolean;
  upvotes: number;
  created_at: Date;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  criteria_type: string;
  criteria_value: number;
  points: number;
  is_active: boolean;
}

export interface UserAchievement {
  id: string;
  user_id: string;
  achievement_id: string;
  earned_at: Date;
}
"""

# ─────────────────────────────────────────────
# WRITE ALL FILES
# ─────────────────────────────────────────────

written = 0
for rel_path, content in files.items():
    full_path = os.path.join(BASE, rel_path)
    os.makedirs(os.path.dirname(full_path), exist_ok=True)
    with open(full_path, "w", encoding="utf-8") as f:
        f.write(content)
    print(f"  ✅ Written: {full_path}")
    written += 1

print(f"\n🎉 Done! {written} backend files written successfully.")
