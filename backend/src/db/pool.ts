import { Pool, QueryResult } from 'pg';
import { env } from '../config/env';
import { logger } from '../utils/logger';

const pool = new Pool({
  connectionString: env.DATABASE_URL,
  ssl: env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : undefined,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

export const query = async (text: string, params?: any[]): Promise<QueryResult & { rowCount: number }> => {
  const start = Date.now();
  try {
    const res = await pool.query(text, params);
    const duration = Date.now() - start;
    logger.debug('executed query', { text: text.substring(0, 80), duration, rows: res.rowCount });
    // Normalize rowCount so callers never receive null
    return { ...res, rowCount: res.rowCount ?? 0 };
  } catch (error) {
    logger.error('database query error', { text: text.substring(0, 80), error });
    throw error;
  }
};

export const testConnection = async (): Promise<boolean> => {
  try {
    const res = await pool.query('SELECT NOW()');
    return (res.rowCount ?? 0) > 0;
  } catch (error) {
    logger.error('Database connection test failed:', error);
    return false;
  }
};

export default pool;
