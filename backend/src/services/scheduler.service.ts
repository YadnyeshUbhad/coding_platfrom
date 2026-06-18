import cron from 'node-cron';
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
          "UPDATE session_questions SET status = 'published', published_at = NOW() WHERE id = $1",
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
