import { Response, NextFunction } from 'express';
import { query } from '../db/pool';

export const getLeaderboard = async (req: any, res: Response, next: NextFunction) => {
  const { sessionId } = req.params;
  try {
    const leaderboard = await query(
      `SELECT le.id, le.rank, le.total_points, le.solved_count, le.accuracy, le.streak, u.id as user_id, u.full_name, u.avatar_url
       FROM leaderboard_entries le
       JOIN users u ON u.id = le.user_id
       WHERE le.session_id = $1
       ORDER BY le.total_points DESC, le.solved_count DESC, le.last_updated ASC`,
      [sessionId]
    );

    res.json({ success: true, data: leaderboard.rows });
  } catch (error) {
    next(error);
  }
};
