import { Response, NextFunction } from 'express';
import { query } from '../db/pool';

export const getProfile = async (req: any, res: Response, next: NextFunction) => {
  const userId = req.user.id;
  try {
    // 1. Fetch user core info
    const userRes = await query(
      `SELECT id, email, full_name, avatar_url, institution, phone, bio, created_at
       FROM users WHERE id = $1`,
      [userId]
    );

    // 2. Fetch stats
    const statsRes = await query(
      `SELECT 
         (SELECT COUNT(DISTINCT question_id) FROM submissions WHERE user_id = $1 AND status = 'accepted') as "solvedCount",
         (SELECT COUNT(*) FROM submissions WHERE user_id = $1) as "totalAttempts",
         (SELECT streak FROM leaderboard_entries WHERE user_id = $1 LIMIT 1) as streak,
         COALESCE(
           ROUND(
             (SELECT COUNT(*) FROM submissions WHERE user_id = $1 AND status = 'accepted')::numeric / 
             NULLIF((SELECT COUNT(*) FROM submissions WHERE user_id = $1), 0) * 100, 2
           ), 0
         ) as accuracy`,
      [userId]
    );

    res.json({
      success: true,
      data: {
        user: userRes.rows[0],
        stats: statsRes.rows[0] || { solvedCount: 0, totalAttempts: 0, streak: 0, accuracy: 0 },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (req: any, res: Response, next: NextFunction) => {
  const userId = req.user.id;
  const { fullName, bio, institution, phone, avatarUrl } = req.body;
  try {
    const updateRes = await query(
      `UPDATE users 
       SET full_name = $1, bio = $2, institution = $3, phone = $4, avatar_url = $5, updated_at = NOW()
       WHERE id = $6 RETURNING id, email, full_name, avatar_url`,
      [fullName, bio || null, institution || null, phone || null, avatarUrl || null, userId]
    );

    res.json({ success: true, data: { user: updateRes.rows[0] } });
  } catch (error) {
    next(error);
  }
};

export const getPublicProfile = async (req: any, res: Response, next: NextFunction) => {
  const { id } = req.params;
  try {
    const userRes = await query(
      'SELECT id, email, full_name, avatar_url, institution, bio, created_at FROM users WHERE id = $1',
      [id]
    );
    if (userRes.rowCount === 0) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    res.json({ success: true, data: userRes.rows[0] });
  } catch (error) {
    next(error);
  }
};

export const getActivityCalendar = async (req: any, res: Response, next: NextFunction) => {
  const userId = req.user.id;
  try {
    // Generate daily activity dataset for last 365 days
    const activity = await query(
      `SELECT TO_CHAR(submitted_at, 'YYYY-MM-DD') as date, COUNT(*)::integer as count
       FROM submissions
       WHERE user_id = $1 AND submitted_at >= NOW() - INTERVAL '365 days'
       GROUP BY TO_CHAR(submitted_at, 'YYYY-MM-DD')
       ORDER BY date ASC`,
      [userId]
    );
    res.json({ success: true, data: activity.rows });
  } catch (error) {
    next(error);
  }
};
