import { Response, NextFunction } from 'express';
import { query } from '../db/pool';
import { getPaginationParams } from '../utils/pagination';

export const getMySubmissions = async (req: any, res: Response, next: NextFunction) => {
  const { page, limit, offset } = getPaginationParams(req.query);
  const { sessionId, questionId } = req.query;
  const userId = req.user.id;

  try {
    let qString = `
      SELECT s.id, s.question_id, s.session_id, s.language, s.status, s.score, s.passed_test_cases, s.total_test_cases, s.execution_time_ms, s.memory_used_kb, s.submitted_at, q.title as question_title
      FROM submissions s
      JOIN questions q ON q.id = s.question_id
      WHERE s.user_id = $1
    `;
    const params: any[] = [userId];

    if (sessionId) {
      params.push(sessionId);
      qString += ` AND s.session_id = $${params.length}`;
    }

    if (questionId) {
      params.push(questionId);
      qString += ` AND s.question_id = $${params.length}`;
    }

    qString += ' ORDER BY s.submitted_at DESC';

    const countRes = await query(`SELECT COUNT(*) FROM (${qString}) as temp`, params);
    const total = parseInt(countRes.rows[0].count, 10);

    params.push(limit, offset);
    qString += ` LIMIT $${params.length - 1} OFFSET $${params.length}`;

    const submissions = await query(qString, params);
    res.json({
      success: true,
      data: submissions.rows,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
};

export const getSubmission = async (req: any, res: Response, next: NextFunction) => {
  const { id } = req.params;
  const userId = req.user.id;
  const role = req.user.role;

  try {
    const subRes = await query(
      `SELECT s.*, q.title as question_title, u.full_name as student_name
       FROM submissions s
       JOIN questions q ON q.id = s.question_id
       JOIN users u ON u.id = s.user_id
       WHERE s.id = $1`,
      [id]
    );

    if (subRes.rowCount === 0) {
      return res.status(404).json({ success: false, error: 'Submission not found', code: 'NOT_FOUND' });
    }

    const submission = subRes.rows[0];

    // Access control
    if (role === 'student' && submission.user_id !== userId) {
      return res.status(403).json({ success: false, error: 'Forbidden', code: 'FORBIDDEN' });
    }

    // Staff can only view if it belongs to a session they own
    if (role === 'staff') {
      const sessionCheck = await query(
        'SELECT id FROM sessions WHERE id = $1 AND staff_id = $2',
        [submission.session_id, userId]
      );
      if (sessionCheck.rowCount === 0) {
        return res.status(403).json({ success: false, error: 'Forbidden: You do not own this session', code: 'FORBIDDEN' });
      }
    }

    // Return the result
    res.json({ success: true, data: submission });
  } catch (error) {
    next(error);
  }
};

export const getSessionSubmissions = async (req: any, res: Response, next: NextFunction) => {
  const { sessionId } = req.params;
  const { page, limit, offset } = getPaginationParams(req.query);
  const userId = req.user.id;

  try {
    // Verify staff own session
    const sessionRes = await query('SELECT id FROM sessions WHERE id = $1 AND staff_id = $2', [sessionId, userId]);
    if (sessionRes.rowCount === 0) {
      return res.status(403).json({ success: false, error: 'Forbidden', code: 'FORBIDDEN' });
    }

    let qString = `
      SELECT s.id, s.language, s.status, s.score, s.passed_test_cases, s.total_test_cases, s.execution_time_ms, s.memory_used_kb, s.submitted_at, q.title as question_title, u.full_name as student_name
      FROM submissions s
      JOIN questions q ON q.id = s.question_id
      JOIN users u ON u.id = s.user_id
      WHERE s.session_id = $1
      ORDER BY s.submitted_at DESC
    `;
    const params: any[] = [sessionId];

    const countRes = await query(`SELECT COUNT(*) FROM (${qString}) as temp`, params);
    const total = parseInt(countRes.rows[0].count, 10);

    params.push(limit, offset);
    qString += ` LIMIT $${params.length - 1} OFFSET $${params.length}`;

    const submissions = await query(qString, params);
    res.json({
      success: true,
      data: submissions.rows,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
};
