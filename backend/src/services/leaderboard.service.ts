import { query } from '../db/pool';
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
