import os

# Define core backend files
files = {}

# 1. Config Environment Variable Validation
files["src/config/env.ts"] = """import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  JWT_ACCESS_SECRET: z.string().min(8),
  JWT_REFRESH_SECRET: z.string().min(8),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  BCRYPT_ROUNDS: z.preprocess((val) => parseInt(val as string, 10), z.number().default(12)),
  PORT: z.preprocess((val) => parseInt(val as string, 10), z.number().default(5000)),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  FRONTEND_URL: z.string().url().default('http://localhost:3000'),
  JUDGE0_API_URL: z.string().url().default('https://judge0-ce.p.rapidapi.com'),
  JUDGE0_API_KEY: z.string().optional().default(''),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid Environment Variables:', parsed.error.format());
  process.exit(1);
}

export const env = parsed.data;
"""

# 2. Database Connection Pool
files["src/db/pool.ts"] = """import { Pool } from 'pg';
import { env } from '../config/env';
import { logger } from '../utils/logger';

const pool = new Pool({
  connectionString: env.DATABASE_URL,
  ssl: env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : undefined,
});

export const query = async (text: string, params?: any[]) => {
  const start = Date.now();
  try {
    const res = await pool.query(text, params);
    const duration = Date.now() - start;
    logger.debug('executed query', { text, duration, rows: res.rowCount });
    return res;
  } catch (error) {
    logger.error('database query error', { text, error });
    throw error;
  }
};

export const testConnection = async (): Promise<boolean> => {
  try {
    const res = await pool.query('SELECT NOW()');
    return res.rowCount > 0;
  } catch (error) {
    logger.error('Database connection test failed:', error);
    return false;
  }
};

export default pool;
"""

# 3. TypeScript Interfaces
files["src/types/index.ts"] = """export interface User {
  id: string;
  email: string;
  full_name: string;
  role_id: string;
  role_name: 'admin' | 'staff' | 'student';
  avatar_url: string | null;
  is_active: boolean;
  is_email_verified: boolean;
  institution: string | null;
  phone: string | null;
  bio: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface JWTPayload {
  userId: string;
  email: string;
  role: 'admin' | 'staff' | 'student';
  iat?: number;
  exp?: number;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  code?: string;
  message?: string;
}

export interface PaginationQuery {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface Session {
  id: string;
  staff_id: string;
  title: string;
  description: string | null;
  join_code: string;
  status: 'active' | 'archived' | 'ended';
  submission_mode: 'practice' | 'strict' | 'contest';
  max_students: number | null;
  starts_at: Date | null;
  ends_at: Date | null;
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
  constraints: string | null;
  input_format: string | null;
  output_format: string | null;
  difficulty: 'easy' | 'medium' | 'hard' | 'very_hard';
  category_id: string | null;
  tags: string[];
  time_limit_ms: number;
  memory_limit_mb: number;
  status: 'draft' | 'approved' | 'archived';
  approval_status: 'pending' | 'approved' | 'rejected';
  approved_by: string | null;
  approved_at: Date | null;
  version: number;
  is_shared: boolean;
  total_attempts: number;
  total_solves: number;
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
  created_at?: Date;
}

export interface Submission {
  id: string;
  user_id: string;
  question_id: string;
  session_id: string | null;
  session_question_id: string | null;
  language: 'c' | 'cpp' | 'java' | 'python' | 'javascript';
  code: string;
  status: 'pending' | 'running' | 'accepted' | 'wrong_answer' | 'runtime_error' | 'compilation_error' | 'time_limit_exceeded' | 'memory_limit_exceeded' | 'partial';
  score: number;
  total_test_cases: number;
  passed_test_cases: number;
  execution_time_ms: number | null;
  memory_used_kb: number | null;
  error_message: string | null;
  is_best: boolean;
  submitted_at: Date;
}
"""

# 4. Logger Helper
files["src/utils/logger.ts"] = """import winston from 'winston';
import { env } from '../config/env';

const levels = {
  error: 0,
  warn: 1,
  info: 2,
  http: 3,
  debug: 4,
};

const colors = {
  error: 'red',
  warn: 'yellow',
  info: 'green',
  http: 'magenta',
  debug: 'white',
};

winston.addColors(colors);

const format = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss:ms' }),
  winston.format.colorize({ all: true }),
  winston.format.printf(
    (info) => `[${info.timestamp}] [${info.level}]: ${info.message}`
  )
);

const transports = [
  new winston.transports.Console(),
];

export const logger = winston.createLogger({
  level: env.NODE_ENV === 'development' ? 'debug' : 'info',
  levels,
  format,
  transports,
});
"""

# 5. JWT Helper
files["src/utils/jwt.ts"] = """import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { JWTPayload } from '../types';

export const generateAccessToken = (payload: JWTPayload): string => {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN,
  });
};

export const generateRefreshToken = (userId: string): string => {
  return jwt.sign({ userId }, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN,
  });
};

export const verifyAccessToken = (token: string): JWTPayload => {
  return jwt.verify(token, env.JWT_ACCESS_SECRET) as JWTPayload;
};

export const verifyRefreshToken = (token: string): { userId: string } => {
  return jwt.verify(token, env.JWT_REFRESH_SECRET) as { userId: string };
};
"""

# 6. Crypto Helpers
files["src/utils/crypto.ts"] = """import crypto from 'crypto';

export const generateToken = (): string => {
  return crypto.randomBytes(32).toString('hex');
};

export const hashToken = (token: string): string => {
  return crypto.createHash('sha256').update(token).digest('hex');
};
"""

# 7. Pagination Helper
files["src/utils/pagination.ts"] = """export interface PaginatedResult<T> {
  success: boolean;
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export const getPaginationParams = (query: any) => {
  const page = Math.max(1, parseInt(query.page as string, 10) || 1);
  const limit = Math.max(1, Math.min(100, parseInt(query.limit as string, 10) || 10));
  const offset = (page - 1) * limit;
  const search = (query.search as string) || '';
  const sortBy = (query.sortBy as string) || 'created_at';
  const sortOrder = (query.sortOrder as string) === 'asc' ? 'ASC' : 'DESC';

  return { page, limit, offset, search, sortBy, sortOrder };
};
"""

# 8. Input Sanitization
files["src/utils/sanitize.ts"] = """import { FilterXSS } from 'xss';

const xssFilter = new FilterXSS({
  whiteList: {}, // Strip all HTML tags entirely for plain fields
  stripIgnoreTag: true,
  stripIgnoreTagBody: ['script', 'style'],
});

export const sanitizeInput = (input: string): string => {
  if (typeof input !== 'string') return input;
  return xssFilter.process(input).trim();
};

export const sanitizeObject = <T extends Record<string, any>>(obj: T): T => {
  const result = { ...obj };
  for (const key in result) {
    if (typeof result[key] === 'string') {
      result[key] = sanitizeInput(result[key]) as any;
    } else if (result[key] && typeof result[key] === 'object' && !Array.isArray(result[key])) {
      result[key] = sanitizeObject(result[key]);
    }
  }
  return result;
};
"""

# 9. Slug Generator
files["src/utils/slug.ts"] = """import slugify from 'slugify';

export const generateSlug = (text: string): string => {
  return slugify(text, {
    lower: true,
    strict: true,
    trim: true,
  });
};
"""

# 10. Auth Middleware
files["src/middleware/auth.ts"] = """import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/jwt';
import { query } from '../db/pool';
import { JWTPayload } from '../types';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: 'admin' | 'staff' | 'student';
  };
}

export const authenticate = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, error: 'Unauthorized: Missing token', code: 'TOKEN_MISSING' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const payload = verifyAccessToken(token);
    
    // Check if user is active
    const userRes = await query('SELECT is_active FROM users WHERE id = $1', [payload.userId]);
    if (userRes.rowCount === 0 || !userRes.rows[0].is_active) {
      return res.status(401).json({ success: false, error: 'Unauthorized: User is inactive', code: 'USER_INACTIVE' });
    }

    req.user = {
      id: payload.userId,
      email: payload.email,
      role: payload.role,
    };
    next();
  } catch (error: any) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, error: 'Token expired', code: 'TOKEN_EXPIRED' });
    }
    return res.status(401).json({ success: false, error: 'Unauthorized: Invalid token', code: 'TOKEN_INVALID' });
  }
};

export const authorize = (...roles: ('admin' | 'staff' | 'student')[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ success: false, error: 'Forbidden: Insufficient permissions', code: 'FORBIDDEN' });
    }
    next();
  };
};
"""

# Write all files
backend_root = "d:/coding_platfrom/backend"
for path, content in files.items():
    full_path = os.path.join(backend_root, path)
    os.makedirs(os.path.dirname(full_path), exist_ok=True)
    with open(full_path, "w", encoding="utf-8") as f:
        f.write(content)

print("Backend core files created successfully!")
