import os

files = {}

# 1. Middlewares: rateLimiter.ts
files["src/middleware/rateLimiter.ts"] = """import rateLimit from 'express-rate-limit';

export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per window
  message: {
    success: false,
    error: 'Too many requests from this IP, please try again after 15 minutes',
    code: 'RATE_LIMIT_EXCEEDED',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15, // Limit each IP to 15 login/register attempts per window
  message: {
    success: false,
    error: 'Too many auth requests, please try again after 15 minutes',
    code: 'AUTH_RATE_LIMIT_EXCEEDED',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

export const executionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30, // Limit each IP to 30 code executions per window
  message: {
    success: false,
    error: 'Execution limit exceeded. Please wait before compiling again',
    code: 'EXECUTION_RATE_LIMIT_EXCEEDED',
  },
  standardHeaders: true,
  legacyHeaders: false,
});
"""

# 2. Middlewares: auditLog.ts
files["src/middleware/auditLog.ts"] = """import { Response, NextFunction } from 'express';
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
"""

# 3. Middlewares: validate.ts
files["src/middleware/validate.ts"] = """import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';

export const validate = (schema: ZodSchema) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      req.body = await schema.parseAsync(req.body);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({
          success: false,
          error: 'Validation failed',
          code: 'VALIDATION_ERROR',
          details: error.errors.map(err => ({ field: err.path.join('.'), message: err.message })),
        });
      }
      next(error);
    }
  };
};
"""

# 4. Middlewares: errorHandler.ts
files["src/middleware/errorHandler.ts"] = """import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

export const errorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
  logger.error('Unhandled server error:', err);

  // Database Unique Violation
  if (err.code === '23505') {
    return res.status(400).json({
      success: false,
      error: 'Resource already exists or constraint violation',
      code: 'DUPLICATE_RESOURCE',
    });
  }

  // Database Reference Violation
  if (err.code === '23503') {
    return res.status(400).json({
      success: false,
      error: 'Foreign key integrity violation',
      code: 'INTEGRITY_VIOLATION',
    });
  }

  const status = err.status || 500;
  const message = err.message || 'Internal Server Error';
  const code = err.code || 'INTERNAL_SERVER_ERROR';

  res.status(status).json({
    success: false,
    error: message,
    code,
  });
};
"""

# 5. Middlewares: sessionIsolation.ts
files["src/middleware/sessionIsolation.ts"] = """import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from './auth';
import { query } from '../db/pool';

export const requireSessionMembership = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  const { sessionId } = req.params;
  const userId = req.user?.id;
  const role = req.user?.role;

  if (!sessionId || !userId) {
    return res.status(400).json({ success: false, error: 'Missing session or user parameters', code: 'BAD_REQUEST' });
  }

  // Staff and Admins bypass session membership checks for their own/all sessions
  if (role === 'admin') {
    return next();
  }

  try {
    if (role === 'staff') {
      const sessionRes = await query('SELECT id FROM sessions WHERE id = $1 AND staff_id = $2', [sessionId, userId]);
      if (sessionRes.rowCount === 0) {
        return res.status(403).json({ success: false, error: 'Forbidden: You do not own this session', code: 'FORBIDDEN' });
      }
      return next();
    }

    // Students must be session members
    const memberRes = await query(
      'SELECT id FROM session_members WHERE session_id = $1 AND user_id = $2',
      [sessionId, userId]
    );

    if (memberRes.rowCount === 0) {
      return res.status(403).json({ success: false, error: 'Forbidden: You are not enrolled in this session', code: 'SESSION_NOT_MEMBER' });
    }

    next();
  } catch (error) {
    next(error);
  }
};
"""

# 6. Validators: auth.validators.ts
files["src/validators/auth.validators.ts"] = """import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]{8,}$/, 
    'Password must contain at least 8 characters, one uppercase, one lowercase, one number, and one special character'),
  full_name: z.string().min(2),
  role: z.enum(['staff', 'student']),
  institution: z.string().optional(),
  phone: z.string().optional(),
  bio: z.string().optional(),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

export const resetPasswordSchema = z.object({
  token: z.string(),
  password: z.string().min(8),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string(),
  newPassword: z.string().min(8),
});
"""

# 7. Validators: question.validators.ts
files["src/validators/question.validators.ts"] = """import { z } from 'zod';

export const testCaseSchema = z.object({
  input: z.string(),
  expected_output: z.string(),
  explanation: z.string().optional(),
});

export const questionSchema = z.object({
  title: z.string().min(3),
  description: z.string().min(10),
  constraints: z.string().optional(),
  input_format: z.string().optional(),
  output_format: z.string().optional(),
  difficulty: z.enum(['easy', 'medium', 'hard', 'very_hard']),
  category_id: z.string().uuid().optional().nullable(),
  tags: z.array(z.string()).optional(),
  time_limit_ms: z.number().int().min(100).max(10000).default(2000),
  memory_limit_mb: z.number().int().min(16).max(1024).default(256),
  is_shared: z.boolean().default(false),
  visible_test_cases: z.array(testCaseSchema).max(3),
  hidden_test_cases: z.array(testCaseSchema).min(1).max(17),
});
"""

# 8. Services: session.service.ts
files["src/services/session.service.ts"] = """import crypto from 'crypto';

export const generateJoinCode = (): string => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Readable alphanumeric
  let code = 'CRT-';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(crypto.randomInt(chars.length));
  }
  return code;
};
"""

# 9. Services: judge0.service.ts
files["src/services/judge0.service.ts"] = """import axios from 'axios';
import { env } from '../config/env';
import { logger } from '../utils/logger';

const JUDGE0_LANGUAGES: Record<string, number> = {
  c: 50,
  cpp: 54,
  java: 62,
  python: 71,
  javascript: 63,
};

export interface Judge0SubmissionResult {
  stdout: string | null;
  stderr: string | null;
  compile_output: string | null;
  message: string | null;
  time: string | null; // execution time in seconds
  memory: number | null; // memory in kb
  status: {
    id: number;
    description: string;
  };
}

export const submitToJudge0 = async (
  code: string,
  language: string,
  stdin: string,
  expectedOutput: string,
  timeLimitMs: number,
  memoryLimitMb: number
): Promise<Judge0SubmissionResult> => {
  const languageId = JUDGE0_LANGUAGES[language];
  if (!languageId) {
    throw new Error(`Unsupported language: ${language}`);
  }

  const options = {
    method: 'POST',
    url: `${env.JUDGE0_API_URL}/submissions`,
    params: { base64_encoded: 'false', wait: 'true' },
    headers: {
      'content-type': 'application/json',
      'Content-Type': 'application/json',
      ...(env.JUDGE0_API_KEY ? { 'X-RapidAPI-Key': env.JUDGE0_API_KEY } : {}),
      ...(env.JUDGE0_API_KEY ? { 'X-RapidAPI-Host': 'judge0-ce.p.rapidapi.com' } : {}),
    },
    data: {
      source_code: code,
      language_id: languageId,
      stdin: stdin,
      expected_output: expectedOutput,
      cpu_time_limit: (timeLimitMs / 1000).toString(),
      memory_limit: (memoryLimitMb * 1024).toString(),
    },
  };

  try {
    const response = await axios.request(options);
    return response.data;
  } catch (error) {
    logger.error('Judge0 connection error:', error);
    throw new Error('Code execution engine is temporarily unavailable');
  }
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
    default: return 'runtime_error';
  }
};
"""

# 10. Services: leaderboard.service.ts
files["src/services/leaderboard.service.ts"] = """import { query } from '../db/pool';
import { Submission, Question } from '../types';

export const updateLeaderboardEntry = async (
  sessionId: string,
  userId: string,
  questionDifficulty: string,
  isAccepted: boolean
) => {
  try {
    // 1. Calculate score to add
    let pointsToAdd = 0;
    if (isAccepted) {
      switch (questionDifficulty) {
        case 'easy': pointsToAdd = 10; break;
        case 'medium': pointsToAdd = 25; break;
        case 'hard': pointsToAdd = 50; break;
        case 'very_hard': pointsToAdd = 100; break;
      }
    }

    // 2. Upsert entry
    await query(
      `INSERT INTO leaderboard_entries (session_id, user_id, total_points, solved_count, last_updated)
       VALUES ($1, $2, $3, $4, NOW())
       ON CONFLICT (session_id, user_id) DO UPDATE SET
         total_points = leaderboard_entries.total_points + EXCLUDED.total_points,
         solved_count = leaderboard_entries.solved_count + EXCLUDED.solved_count,
         last_updated = NOW()`,
      [sessionId, userId, pointsToAdd, isAccepted ? 1 : 0]
    );

    // 3. Recalculate rank standings
    const standings = await query(
      `SELECT id FROM leaderboard_entries 
       WHERE session_id = $1 
       ORDER BY total_points DESC, solved_count DESC, last_updated ASC`,
      [sessionId]
    );

    for (let i = 0; i < standings.rowCount; i++) {
      const entryId = standings.rows[i].id;
      await query('UPDATE leaderboard_entries SET rank = $1 WHERE id = $2', [i + 1, entryId]);
    }
  } catch (error) {
    console.error('Failed to update leaderboard entry:', error);
  }
};
"""

# 11. Services: notification.service.ts
files["src/services/notification.service.ts"] = """import { query } from '../db/pool';

export const createNotification = async (userId: string, type: string, title: string, body: string, metadata: object = {}) => {
  await query(
    `INSERT INTO notifications (user_id, type, title, body, metadata)
     VALUES ($1, $2, $3, $4, $5)`,
    [userId, type, title, body, JSON.stringify(metadata)]
  );
};

export const createBulkNotifications = async (userIds: string[], type: string, title: string, body: string, metadata: object = {}) => {
  if (userIds.length === 0) return;
  for (const id of userIds) {
    await createNotification(id, type, title, body, metadata);
  }
};

export const notifySessionMembers = async (sessionId: string, type: string, title: string, body: string, metadata: object = {}) => {
  const membersRes = await query('SELECT user_id FROM session_members WHERE session_id = $1', [sessionId]);
  const userIds = membersRes.rows.map(r => r.user_id);
  await createBulkNotifications(userIds, type, title, body, metadata);
};
"""

# 12. Services: achievement.service.ts
files["src/services/achievement.service.ts"] = """import { query } from '../db/pool';
import { createNotification } from './notification.service';

export const checkAndAwardAchievements = async (userId: string, sessionId: string | null) => {
  try {
    // 1. Solves count
    const solvesRes = await query(
      `SELECT COUNT(DISTINCT question_id) as count FROM submissions 
       WHERE user_id = $1 AND status = 'accepted'`,
      [userId]
    );
    const count = parseInt(solvesRes.rows[0].count, 10);

    const awardAchievement = async (slug: string) => {
      const achRes = await query('SELECT id, name FROM achievements WHERE slug = $1', [slug]);
      if (achRes.rowCount > 0) {
        const achId = achRes.rows[0].id;
        const achName = achRes.rows[0].name;

        const insertRes = await query(
          `INSERT INTO user_achievements (user_id, achievement_id, session_id)
           VALUES ($1, $2, $3)
           ON CONFLICT (user_id, achievement_id, session_id) DO NOTHING`,
          [userId, achId, sessionId]
        );

        if (insertRes.rowCount > 0) {
          await createNotification(
            userId,
            'achievement_earned',
            'Achievement Unlocked!',
            `Congratulations! You unlocked the "${achName}" badge.`,
            { slug, achievementId: achId }
          );
        }
      }
    };

    if (count >= 1) await awardAchievement('first_solve');
    if (count >= 10) await awardAchievement('solve_10');
    if (count >= 50) await awardAchievement('solve_50');
    if (count >= 100) await awardAchievement('solve_100');

  } catch (error) {
    console.error('Failed to check achievements:', error);
  }
};
"""

# 13. Services: scheduler.service.ts
files["src/services/scheduler.service.ts"] = """import cron from 'node-cron';
import { query } from '../db/pool';
import { notifySessionMembers } from './notification.service';
import { logger } from '../utils/logger';

export const startScheduler = () => {
  logger.info('Scheduler service initialized.');
  cron.schedule('* * * * *', async () => {
    try {
      const now = new Date();
      // Find scheduled publications that need execution
      const publications = await query(
        `SELECT sp.id, sp.session_question_id, sq.session_id, sq.question_id, q.title 
         FROM scheduled_publications sp
         JOIN session_questions sq ON sq.id = sp.session_question_id
         JOIN questions q ON q.id = sq.question_id
         WHERE sp.scheduled_at <= $1 AND sp.is_executed = false`,
        [now]
      );

      for (const pub of publications.rows) {
        // Start transaction
        await query('BEGIN');
        
        // 1. Update session question status to published
        await query(
          'UPDATE session_questions SET status = \'published\', published_at = NOW() WHERE id = $1',
          [pub.session_question_id]
        );

        // 2. Mark scheduled publication as executed
        await query(
          'UPDATE scheduled_publications SET is_executed = true, executed_at = NOW() WHERE id = $1',
          [pub.id]
        );

        await query('COMMIT');

        // 3. Notify session members
        await notifySessionMembers(
          pub.session_id,
          'new_question',
          'New Question Published',
          `The question "${pub.title}" is now available to solve.`,
          { questionId: pub.question_id, sessionId: pub.session_id }
        );

        logger.info(`Automatically published scheduled question ${pub.question_id} to session ${pub.session_id}`);
      }
    } catch (error) {
      await query('ROLLBACK');
      logger.error('Scheduler execution error:', error);
    }
  });
};
"""

# Write all files
backend_root = "d:/coding_platfrom/backend"
for path, content in files.items():
    full_path = os.path.join(backend_root, path)
    os.makedirs(os.path.dirname(full_path), exist_ok=True)
    with open(full_path, "w", encoding="utf-8") as f:
        f.write(content)

print("Backend middleware, validators and services created successfully!")
