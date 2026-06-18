import os

files = {}

# 1. Session Controller
files["src/controllers/session.controller.ts"] = """import { Response, NextFunction } from 'express';
import { query } from '../db/pool';
import { generateJoinCode } from '../services/session.service';
import { getPaginationParams } from '../utils/pagination';

export const createSession = async (req: any, res: Response, next: NextFunction) => {
  const { title, description, submission_mode, max_students, starts_at, ends_at, is_public } = req.body;
  const staffId = req.user.id;

  try {
    const joinCode = generateJoinCode();
    const newSession = await query(
      `INSERT INTO sessions (staff_id, title, description, join_code, submission_mode, max_students, starts_at, ends_at, is_public)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
      [staffId, title, description || null, joinCode, submission_mode || 'strict', max_students || null, starts_at || null, ends_at || null, is_public || false]
    );

    res.status(201).json({ success: true, data: newSession.rows[0] });
  } catch (error) {
    next(error);
  }
};

export const getSessions = async (req: any, res: Response, next: NextFunction) => {
  const { page, limit, offset } = getPaginationParams(req.query);
  const userId = req.user.id;
  const role = req.user.role;

  try {
    let qString = '';
    const params: any[] = [];

    if (role === 'staff') {
      qString = 'SELECT * FROM sessions WHERE staff_id = $1 ORDER BY created_at DESC';
      params.push(userId);
    } else {
      qString = `
        SELECT s.* FROM sessions s
        JOIN session_members sm ON sm.session_id = s.id
        WHERE sm.user_id = $1
        ORDER BY sm.joined_at DESC
      `;
      params.push(userId);
    }

    const countRes = await query(`SELECT COUNT(*) FROM (${qString}) as temp`, params);
    const total = parseInt(countRes.rows[0].count, 10);

    params.push(limit, offset);
    qString += ` LIMIT $${params.length - 1} OFFSET $${params.length}`;

    const sessions = await query(qString, params);
    res.json({
      success: true,
      data: sessions.rows,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
};

export const getSession = async (req: any, res: Response, next: NextFunction) => {
  const { id } = req.params;
  try {
    const sessionRes = await query(
      `SELECT s.*, u.full_name as staff_name FROM sessions s
       JOIN users u ON u.id = s.staff_id
       WHERE s.id = $1`,
      [id]
    );

    if (sessionRes.rowCount === 0) {
      return res.status(404).json({ success: false, error: 'Session not found', code: 'NOT_FOUND' });
    }

    res.json({ success: true, data: sessionRes.rows[0] });
  } catch (error) {
    next(error);
  }
};

export const updateSession = async (req: any, res: Response, next: NextFunction) => {
  const { id } = req.params;
  const { title, description, submission_mode, max_students, starts_at, ends_at, is_public } = req.body;
  const userId = req.user.id;

  try {
    const updateRes = await query(
      `UPDATE sessions 
       SET title = $1, description = $2, submission_mode = $3, max_students = $4, starts_at = $5, ends_at = $6, is_public = $7, updated_at = NOW()
       WHERE id = $8 AND staff_id = $9 RETURNING *`,
      [title, description || null, submission_mode, max_students || null, starts_at || null, ends_at || null, is_public, id, userId]
    );

    if (updateRes.rowCount === 0) {
      return res.status(404).json({ success: false, error: 'Session not found or forbidden', code: 'NOT_FOUND' });
    }

    res.json({ success: true, data: updateRes.rows[0] });
  } catch (error) {
    next(error);
  }
};

export const archiveSession = async (req: any, res: Response, next: NextFunction) => {
  const { id } = req.params;
  const userId = req.user.id;
  try {
    const resUpdate = await query(
      'UPDATE sessions SET status = \'archived\', updated_at = NOW() WHERE id = $1 AND staff_id = $2 RETURNING id',
      [id, userId]
    );

    if (resUpdate.rowCount === 0) {
      return res.status(404).json({ success: false, error: 'Session not found or forbidden', code: 'NOT_FOUND' });
    }

    res.json({ success: true, message: 'Session archived successfully' });
  } catch (error) {
    next(error);
  }
};

export const regenerateCode = async (req: any, res: Response, next: NextFunction) => {
  const { id } = req.params;
  const userId = req.user.id;
  try {
    const newCode = generateJoinCode();
    const updateRes = await query(
      'UPDATE sessions SET join_code = $1, updated_at = NOW() WHERE id = $2 AND staff_id = $3 RETURNING join_code',
      [newCode, id, userId]
    );

    if (updateRes.rowCount === 0) {
      return res.status(404).json({ success: false, error: 'Session not found or forbidden', code: 'NOT_FOUND' });
    }

    res.json({ success: true, data: { join_code: newCode } });
  } catch (error) {
    next(error);
  }
};

export const joinSession = async (req: any, res: Response, next: NextFunction) => {
  const { joinCode } = req.body;
  const studentId = req.user.id;

  try {
    const sessionRes = await query('SELECT id, status, max_students FROM sessions WHERE join_code = $1', [joinCode]);
    if (sessionRes.rowCount === 0) {
      return res.status(404).json({ success: false, error: 'Invalid join code', code: 'INVALID_JOIN_CODE' });
    }

    const session = sessionRes.rows[0];
    if (session.status !== 'active') {
      return res.status(400).json({ success: false, error: 'Session is not active', code: 'SESSION_INACTIVE' });
    }

    // Check capacity
    if (session.max_students) {
      const countRes = await query('SELECT COUNT(*) FROM session_members WHERE session_id = $1', [session.id]);
      const currentCount = parseInt(countRes.rows[0].count, 10);
      if (currentCount >= session.max_students) {
        return res.status(400).json({ success: false, error: 'Session has reached maximum capacity', code: 'SESSION_FULL' });
      }
    }

    // Enroll student
    await query(
      'INSERT INTO session_members (session_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [session.id, studentId]
    );

    res.json({ success: true, data: { sessionId: session.id } });
  } catch (error) {
    next(error);
  }
};

export const getSessionMembers = async (req: any, res: Response, next: NextFunction) => {
  const { id } = req.params;
  const userId = req.user.id;
  try {
    const sessionCheck = await query('SELECT id FROM sessions WHERE id = $1 AND staff_id = $2', [id, userId]);
    if (sessionCheck.rowCount === 0) {
      return res.status(403).json({ success: false, error: 'Forbidden', code: 'FORBIDDEN' });
    }

    const members = await query(
      `SELECT sm.joined_at, u.id, u.email, u.full_name, u.institution
       FROM session_members sm
       JOIN users u ON u.id = sm.user_id
       WHERE sm.session_id = $1
       ORDER BY u.full_name ASC`,
      [id]
    );

    res.json({ success: true, data: members.rows });
  } catch (error) {
    next(error);
  }
};

export const leaveSession = async (req: any, res: Response, next: NextFunction) => {
  const { id } = req.params;
  const userId = req.user.id;
  try {
    const deleteRes = await query(
      'DELETE FROM session_members WHERE session_id = $1 AND user_id = $2 RETURNING id',
      [id, userId]
    );

    if (deleteRes.rowCount === 0) {
      return res.status(404).json({ success: false, error: 'Not a member of this session', code: 'NOT_FOUND' });
    }

    res.json({ success: true, message: 'Left session successfully' });
  } catch (error) {
    next(error);
  }
};
"""

# 2. Question Controller
files["src/controllers/question.controller.ts"] = """import { Response, NextFunction } from 'express';
import { query } from '../db/pool';
import { generateSlug } from '../utils/slug';
import { getPaginationParams } from '../utils/pagination';

export const getQuestions = async (req: any, res: Response, next: NextFunction) => {
  const { page, limit, offset, search, sortBy, sortOrder } = getPaginationParams(req.query);
  const { difficulty, categoryId, status } = req.query;
  const userId = req.user.id;
  const role = req.user.role;

  try {
    let qString = `
      SELECT q.id, q.title, q.slug, q.difficulty, q.tags, q.version, q.is_shared, q.created_at, qc.name as category_name
      FROM questions q
      LEFT JOIN question_categories qc ON qc.id = q.category_id
      WHERE (q.title ILIKE $1 OR q.description ILIKE $1)
    `;
    const params: any[] = [`%${search}%`];

    // Staff sees shared questions or questions they created themselves
    if (role === 'staff') {
      qString += ' AND (q.created_by = $2 OR q.is_shared = true)';
      params.push(userId);
    }

    if (difficulty) {
      params.push(difficulty);
      qString += ` AND q.difficulty = $${params.length}`;
    }

    if (categoryId) {
      params.push(categoryId);
      qString += ` AND q.category_id = $${params.length}`;
    }

    if (status && role === 'admin') {
      params.push(status);
      qString += ` AND q.status = $${params.length}`;
    }

    qString += ` ORDER BY q.${sortBy} ${sortOrder}`;

    const countRes = await query(`SELECT COUNT(*) FROM (${qString}) as temp`, params);
    const total = parseInt(countRes.rows[0].count, 10);

    params.push(limit, offset);
    qString += ` LIMIT $${params.length - 1} OFFSET $${params.length}`;

    const questions = await query(qString, params);
    res.json({
      success: true,
      data: {
        questions: questions.rows,
      },
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
};

export const createQuestion = async (req: any, res: Response, next: NextFunction) => {
  const { title, description, constraints, input_format, output_format, difficulty, category_id, tags, time_limit_ms, memory_limit_mb, is_shared, visible_test_cases, hidden_test_cases } = req.body;
  const userId = req.user.id;

  try {
    const slug = generateSlug(title) + '-' + Math.floor(Math.random() * 1000);
    
    await query('BEGIN');

    // 1. Insert question
    const questionRes = await query(
      `INSERT INTO questions (created_by, title, slug, description, constraints, input_format, output_format, difficulty, category_id, tags, time_limit_ms, memory_limit_mb, is_shared, status, approval_status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, 'approved', 'approved') RETURNING *`,
      [userId, title, slug, description, constraints || null, input_format || null, output_format || null, difficulty, category_id || null, tags || [], time_limit_ms, memory_limit_mb, is_shared]
    );
    const question = questionRes.rows[0];

    // 2. Insert version details
    await query(
      `INSERT INTO question_versions (question_id, version, title, description, constraints, input_format, output_format, difficulty, tags, changed_by)
       VALUES ($1, 1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [question.id, title, description, constraints || null, input_format || null, output_format || null, difficulty, tags || [], userId]
    );

    // 3. Insert visible test cases (max 3)
    if (visible_test_cases && Array.isArray(visible_test_cases)) {
      for (let i = 0; i < Math.min(3, visible_test_cases.length); i++) {
        const tc = visible_test_cases[i];
        await query(
          'INSERT INTO visible_test_cases (question_id, input, expected_output, explanation, order_index) VALUES ($1, $2, $3, $4, $5)',
          [question.id, tc.input, tc.expected_output, tc.explanation || null, i]
        );
      }
    }

    // 4. Insert hidden test cases (max 17)
    if (hidden_test_cases && Array.isArray(hidden_test_cases)) {
      for (let i = 0; i < Math.min(17, hidden_test_cases.length); i++) {
        const tc = hidden_test_cases[i];
        await query(
          'INSERT INTO hidden_test_cases (question_id, input, expected_output, order_index) VALUES ($1, $2, $3, $4)',
          [question.id, tc.input, tc.expected_output, i]
        );
      }
    }

    await query('COMMIT');
    res.status(201).json({ success: true, data: question });
  } catch (error) {
    await query('ROLLBACK');
    next(error);
  }
};

export const getQuestion = async (req: any, res: Response, next: NextFunction) => {
  const { id } = req.params;
  const userId = req.user.id;
  const role = req.user.role;

  try {
    const questionRes = await query('SELECT * FROM questions WHERE id = $1', [id]);
    if (questionRes.rowCount === 0) {
      return res.status(404).json({ success: false, error: 'Question not found', code: 'NOT_FOUND' });
    }

    const question = questionRes.rows[0];

    // Verify access
    if (role === 'staff' && question.created_by !== userId && !question.is_shared) {
      return res.status(403).json({ success: false, error: 'Forbidden: Private question', code: 'FORBIDDEN' });
    }

    const visibleRes = await query('SELECT * FROM visible_test_cases WHERE question_id = $1 ORDER BY order_index ASC', [id]);
    const hiddenRes = await query('SELECT id, order_index FROM hidden_test_cases WHERE question_id = $1 ORDER BY order_index ASC', [id]);

    const result = {
      ...question,
      visible_test_cases: visibleRes.rows,
      hidden_test_cases: role === 'student' ? [] : hiddenRes.rows, // Students never see hidden case metadata/answers
    };

    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

export const updateQuestion = async (req: any, res: Response, next: NextFunction) => {
  const { id } = req.params;
  const { title, description, constraints, input_format, output_format, difficulty, category_id, tags, time_limit_ms, memory_limit_mb, is_shared, visible_test_cases, hidden_test_cases } = req.body;
  const userId = req.user.id;

  try {
    const questionCheck = await query('SELECT created_by, version FROM questions WHERE id = $1', [id]);
    if (questionCheck.rowCount === 0) {
      return res.status(404).json({ success: false, error: 'Question not found', code: 'NOT_FOUND' });
    }

    if (req.user.role !== 'admin' && questionCheck.rows[0].created_by !== userId) {
      return res.status(403).json({ success: false, error: 'Forbidden: You did not create this question', code: 'FORBIDDEN' });
    }

    const newVersion = questionCheck.rows[0].version + 1;

    await query('BEGIN');

    // 1. Update question
    await query(
      `UPDATE questions
       SET title = $1, description = $2, constraints = $3, input_format = $4, output_format = $5, difficulty = $6, category_id = $7, tags = $8, time_limit_ms = $9, memory_limit_mb = $10, is_shared = $11, version = $12, updated_at = NOW()
       WHERE id = $13`,
      [title, description, constraints || null, input_format || null, output_format || null, difficulty, category_id || null, tags || [], time_limit_ms, memory_limit_mb, is_shared, newVersion, id]
    );

    // 2. Insert version details
    await query(
      `INSERT INTO question_versions (question_id, version, title, description, constraints, input_format, output_format, difficulty, tags, changed_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [id, newVersion, title, description, constraints || null, input_format || null, output_format || null, difficulty, tags || [], userId]
    );

    // 3. Re-insert test cases
    await query('DELETE FROM visible_test_cases WHERE question_id = $1', [id]);
    if (visible_test_cases && Array.isArray(visible_test_cases)) {
      for (let i = 0; i < Math.min(3, visible_test_cases.length); i++) {
        const tc = visible_test_cases[i];
        await query(
          'INSERT INTO visible_test_cases (question_id, input, expected_output, explanation, order_index) VALUES ($1, $2, $3, $4, $5)',
          [id, tc.input, tc.expected_output, tc.explanation || null, i]
        );
      }
    }

    await query('DELETE FROM hidden_test_cases WHERE question_id = $1', [id]);
    if (hidden_test_cases && Array.isArray(hidden_test_cases)) {
      for (let i = 0; i < Math.min(17, hidden_test_cases.length); i++) {
        const tc = hidden_test_cases[i];
        await query(
          'INSERT INTO hidden_test_cases (question_id, input, expected_output, order_index) VALUES ($1, $2, $3, $4)',
          [id, tc.input, tc.expected_output, i]
        );
      }
    }

    await query('COMMIT');
    res.json({ success: true, message: 'Question updated successfully' });
  } catch (error) {
    await query('ROLLBACK');
    next(error);
  }
};

export const deleteQuestion = async (req: any, res: Response, next: NextFunction) => {
  const { id } = req.params;
  const userId = req.user.id;

  try {
    const qCheck = await query('SELECT created_by FROM questions WHERE id = $1', [id]);
    if (qCheck.rowCount === 0) {
      return res.status(404).json({ success: false, error: 'Question not found', code: 'NOT_FOUND' });
    }

    if (req.user.role !== 'admin' && qCheck.rows[0].created_by !== userId) {
      return res.status(403).json({ success: false, error: 'Forbidden', code: 'FORBIDDEN' });
    }

    // Check if published to active sessions
    const sessionCheck = await query(
      `SELECT count(*) FROM session_questions sq
       JOIN sessions s ON s.id = sq.session_id
       WHERE sq.question_id = $1 AND s.status = 'active'`,
      [id]
    );

    if (parseInt(sessionCheck.rows[0].count, 10) > 0) {
      return res.status(400).json({ success: false, error: 'Question is currently published in active sessions and cannot be deleted', code: 'QUESTION_PUBLISHED' });
    }

    await query('DELETE FROM questions WHERE id = $1', [id]);
    res.json({ success: true, message: 'Question deleted successfully' });
  } catch (error) {
    next(error);
  }
};

export const getCategories = async (req: any, res: Response, next: NextFunction) => {
  try {
    const cats = await query('SELECT id, name, slug FROM question_categories ORDER BY name ASC');
    res.json({ success: true, data: cats.rows });
  } catch (error) {
    next(error);
  }
};
"""

# 3. Session Question Controller
files["src/controllers/sessionQuestion.controller.ts"] = """import { Response, NextFunction } from 'express';
import { query } from '../db/pool';
import { notifySessionMembers } from '../services/notification.service';

export const publishQuestion = async (req: any, res: Response, next: NextFunction) => {
  const { sessionId } = req.params;
  const { questionId, orderIndex, scheduledAt } = req.body;
  const userId = req.user.id;

  try {
    // Verify session ownership
    const sessionRes = await query('SELECT title FROM sessions WHERE id = $1 AND staff_id = $2', [sessionId, userId]);
    if (sessionRes.rowCount === 0) {
      return res.status(403).json({ success: false, error: 'Session not found or unauthorized', code: 'FORBIDDEN' });
    }

    const sessionTitle = sessionRes.rows[0].title;
    const status = scheduledAt ? 'draft' : 'published';

    await query('BEGIN');

    // 1. Insert session question
    const sqRes = await query(
      `INSERT INTO session_questions (session_id, question_id, published_by, status, order_index, published_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (session_id, question_id) DO UPDATE SET 
         status = EXCLUDED.status, 
         order_index = EXCLUDED.order_index, 
         published_at = EXCLUDED.published_at
       RETURNING *`,
      [sessionId, questionId, userId, status, orderIndex || 0, scheduledAt ? null : new Date()]
    );
    const sq = sqRes.rows[0];

    // 2. Insert into scheduled publications if scheduled
    if (scheduledAt) {
      await query(
        `INSERT INTO scheduled_publications (session_question_id, scheduled_at, created_by)
         VALUES ($1, $2, $3)`,
        [sq.id, new Date(scheduledAt), userId]
      );
    }

    await query('COMMIT');

    // Send notifications instantly if published
    if (!scheduledAt) {
      const qRes = await query('SELECT title FROM questions WHERE id = $1', [questionId]);
      const title = qRes.rows[0].title;
      await notifySessionMembers(
        sessionId,
        'new_question',
        'New Question Published',
        `A new question "${title}" was published in your session "${sessionTitle}"`,
        { questionId, sessionId }
      );
    }

    res.status(201).json({ success: true, data: sq });
  } catch (error) {
    await query('ROLLBACK');
    next(error);
  }
};

export const unpublishQuestion = async (req: any, res: Response, next: NextFunction) => {
  const { sessionId, qid } = req.params;
  const userId = req.user.id;

  try {
    const sessionRes = await query('SELECT id FROM sessions WHERE id = $1 AND staff_id = $2', [sessionId, userId]);
    if (sessionRes.rowCount === 0) {
      return res.status(403).json({ success: false, error: 'Session not found or unauthorized', code: 'FORBIDDEN' });
    }

    const deleteRes = await query(
      'DELETE FROM session_questions WHERE session_id = $1 AND question_id = $2 RETURNING id',
      [sessionId, qid]
    );

    if (deleteRes.rowCount === 0) {
      return res.status(404).json({ success: false, error: 'Question not published in this session', code: 'NOT_FOUND' });
    }

    res.json({ success: true, message: 'Question unpublished successfully' });
  } catch (error) {
    next(error);
  }
};

export const getSessionQuestions = async (req: any, res: Response, next: NextFunction) => {
  const { sessionId } = req.params;
  const role = req.user.role;
  const userId = req.user.id;

  try {
    let qString = '';
    const params: any[] = [sessionId];

    if (role === 'student') {
      // Students only see 'published' status and no hidden test cases
      qString = `
        SELECT q.id, q.title, q.slug, q.difficulty, q.tags, q.time_limit_ms, q.memory_limit_mb, q.description, q.constraints, q.input_format, q.output_format, sq.order_index, sq.published_at,
          (SELECT status FROM submissions WHERE question_id = q.id AND user_id = $2 AND session_id = $1 ORDER BY submitted_at DESC LIMIT 1) as submission_status
        FROM session_questions sq
        JOIN questions q ON q.id = sq.question_id
        WHERE sq.session_id = $1 AND sq.status = 'published'
        ORDER BY sq.order_index ASC
      `;
      params.push(userId);
    } else {
      // Staff see drafts, published, and schedules
      qString = `
        SELECT q.id, q.title, q.slug, q.difficulty, q.tags, q.created_at, sq.status, sq.order_index, sq.published_at,
          sp.scheduled_at, sp.is_executed
        FROM session_questions sq
        JOIN questions q ON q.id = sq.question_id
        LEFT JOIN scheduled_publications sp ON sp.session_question_id = sq.id
        WHERE sq.session_id = $1
        ORDER BY sq.order_index ASC
      `;
    }

    const result = await query(qString, params);
    res.json({ success: true, data: result.rows });
  } catch (error) {
    next(error);
  }
};
"""

# 4. Code Execution and Submission Controller
files["src/controllers/execution.controller.ts"] = """import { Response, NextFunction } from 'express';
import { query } from '../db/pool';
import { submitToJudge0, mapJudgeStatus } from '../services/judge0.service';
import { updateLeaderboardEntry } from '../services/leaderboard.service';
import { checkAndAwardAchievements } from '../services/achievement.service';

export const runCode = async (req: any, res: Response, next: NextFunction) => {
  const { code, language, questionId, sessionId } = req.body;
  
  try {
    // Get visible test cases for checking
    const tcRes = await query(
      'SELECT id, input, expected_output, explanation FROM visible_test_cases WHERE question_id = $1 ORDER BY order_index ASC',
      [questionId]
    );

    const testCases = tcRes.rows;
    if (testCases.length === 0) {
      return res.status(400).json({ success: false, error: 'No visible test cases defined for this question' });
    }

    const results = [];
    for (const tc of testCases) {
      const exec = await submitToJudge0(code, language, tc.input, tc.expected_output, 2000, 256);
      results.push({
        status: mapJudgeStatus(exec.status.id),
        input: tc.input,
        expected: tc.expected_output,
        actual: exec.stdout,
        error_message: exec.compile_output || exec.stderr || exec.message,
        execution_time_ms: exec.time ? Math.round(parseFloat(exec.time) * 1000) : 0,
        memory_used_kb: exec.memory || 0,
      });
    }

    res.json({ success: true, data: { results } });
  } catch (error) {
    next(error);
  }
};

export const submitCode = async (req: any, res: Response, next: NextFunction) => {
  const { code, language, questionId, sessionId } = req.body;
  const userId = req.user.id;

  try {
    // 1. Fetch time and memory limits
    const qRes = await query('SELECT time_limit_ms, memory_limit_mb, difficulty FROM questions WHERE id = $1', [questionId]);
    if (qRes.rowCount === 0) {
      return res.status(404).json({ success: false, error: 'Question not found' });
    }
    const { time_limit_ms, memory_limit_mb, difficulty } = qRes.rows[0];

    // 2. Fetch all test cases (both visible and hidden)
    const visibleRes = await query('SELECT input, expected_output, false as is_hidden FROM visible_test_cases WHERE question_id = $1', [questionId]);
    const hiddenRes = await query('SELECT input, expected_output, true as is_hidden FROM hidden_test_cases WHERE question_id = $1', [questionId]);
    
    const allCases = [...visibleRes.rows, ...hiddenRes.rows];
    if (allCases.length === 0) {
      return res.status(400).json({ success: false, error: 'Test cases not defined for this question' });
    }

    let passedCount = 0;
    let overallStatus: string = 'accepted';
    let failedTestCase: any = null;
    let maxTimeMs = 0;
    let maxMemoryKb = 0;

    // Run tests
    for (let i = 0; i < allCases.length; i++) {
      const tc = allCases[i];
      const exec = await submitToJudge0(code, language, tc.input, tc.expected_output, time_limit_ms, memory_limit_mb);
      
      const mapped = mapJudgeStatus(exec.status.id);
      
      const execTime = exec.time ? Math.round(parseFloat(exec.time) * 1000) : 0;
      const execMem = exec.memory || 0;
      
      maxTimeMs = Math.max(maxTimeMs, execTime);
      maxMemoryKb = Math.max(maxMemoryKb, execMem);

      if (mapped === 'accepted') {
        passedCount++;
      } else {
        if (overallStatus === 'accepted') {
          overallStatus = mapped;
          failedTestCase = {
            number: i + 1,
            isHidden: tc.is_hidden,
            status: mapped,
            input: tc.is_hidden ? null : tc.input,
            expected: tc.is_hidden ? null : tc.expected_output,
            actual: tc.is_hidden ? null : exec.stdout || exec.stderr || exec.message,
            error_message: exec.compile_output || exec.stderr || exec.message,
          };
        }
      }
    }

    const score = Math.round((passedCount / allCases.length) * 100);

    await query('BEGIN');

    // 3. Create submission record
    const subRes = await query(
      `INSERT INTO submissions (user_id, question_id, session_id, language, code, status, score, total_test_cases, passed_test_cases, execution_time_ms, memory_used_kb, error_message)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING id`,
      [userId, questionId, sessionId || null, language, code, overallStatus, score, allCases.length, passedCount, maxTimeMs, maxMemoryKb, failedTestCase?.error_message || null]
    );
    const subId = subRes.rows[0].id;

    // 4. Update the best submission flag
    const bestRes = await query(
      'SELECT id, score FROM submissions WHERE user_id = $1 AND question_id = $2 AND is_best = true',
      [userId, questionId]
    );
    
    let isBest = false;
    if (bestRes.rowCount === 0 || score > bestRes.rows[0].score) {
      isBest = true;
      await query('UPDATE submissions SET is_best = false WHERE user_id = $1 AND question_id = $2', [userId, questionId]);
      await query('UPDATE submissions SET is_best = true WHERE id = $1', [subId]);
    }

    await query('COMMIT');

    // 5. Update leaderboard and award achievements asynchronously
    if (sessionId) {
      await updateLeaderboardEntry(sessionId, userId, difficulty, overallStatus === 'accepted');
      await checkAndAwardAchievements(userId, sessionId);
    }

    res.json({
      success: true,
      data: {
        submissionId: subId,
        status: overallStatus,
        passed: passedCount,
        total: allCases.length,
        score,
        executionTime: maxTimeMs,
        memoryUsed: maxMemoryKb,
        isBest,
        failedTestCase,
      },
    });
  } catch (error) {
    await query('ROLLBACK');
    next(error);
  }
};
"""

# 5. Solutions Controller
files["src/controllers/solution.controller.ts"] = """import { Response, NextFunction } from 'express';
import { query } from '../db/pool';

export const createOrUpdateSolution = async (req: any, res: Response, next: NextFunction) => {
  const { sessionId, qid } = req.params;
  const { explanation, approach, timeComplexity, spaceComplexity, isPublished, codes } = req.body;
  const userId = req.user.id;

  try {
    // Verify staff has access
    const sessionRes = await query('SELECT staff_id FROM sessions WHERE id = $1', [sessionId]);
    if (sessionRes.rowCount === 0 || sessionRes.rows[0].staff_id !== userId) {
      return res.status(403).json({ success: false, error: 'Session not found or unauthorized', code: 'FORBIDDEN' });
    }

    await query('BEGIN');

    // 1. Upsert Solution
    const solRes = await query(
      `INSERT INTO solutions (question_id, session_question_id, published_by, explanation, approach, time_complexity, space_complexity, is_published, published_at)
       VALUES ($1, (SELECT id FROM session_questions WHERE session_id = $2 AND question_id = $1), $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (question_id, session_question_id) DO UPDATE SET
         explanation = EXCLUDED.explanation,
         approach = EXCLUDED.approach,
         time_complexity = EXCLUDED.time_complexity,
         space_complexity = EXCLUDED.space_complexity,
         is_published = EXCLUDED.is_published,
         published_at = EXCLUDED.published_at,
         updated_at = NOW()
       RETURNING id`,
      [qid, sessionId, userId, explanation, approach, timeComplexity, spaceComplexity, isPublished, isPublished ? new Date() : null]
    );
    const solId = solRes.rows[0].id;

    // 2. Re-create code references
    await query('DELETE FROM solution_codes WHERE solution_id = $1', [solId]);
    if (codes && Array.isArray(codes)) {
      for (const item of codes) {
        await query(
          'INSERT INTO solution_codes (solution_id, language, code) VALUES ($1, $2, $3)',
          [solId, item.language, item.code]
        );
      }
    }

    await query('COMMIT');
    res.json({ success: true, message: 'Solution updated successfully' });
  } catch (error) {
    await query('ROLLBACK');
    next(error);
  }
};

export const getSolution = async (req: any, res: Response, next: NextFunction) => {
  const { sessionId, qid } = req.params;
  const role = req.user.role;

  try {
    let solQuery = `
      SELECT s.*, u.full_name as publisher_name 
      FROM solutions s
      JOIN users u ON u.id = s.published_by
      JOIN session_questions sq ON sq.id = s.session_question_id
      WHERE sq.session_id = $1 AND sq.question_id = $2
    `;
    const params = [sessionId, qid];

    if (role === 'student') {
      solQuery += ' AND s.is_published = true';
    }

    const solRes = await query(solQuery, params);
    if (solRes.rowCount === 0) {
      return res.status(404).json({ success: false, error: 'Solution not found or not published', code: 'NOT_FOUND' });
    }

    const solution = solRes.rows[0];
    const codesRes = await query('SELECT id, language, code FROM solution_codes WHERE solution_id = $1', [solution.id]);

    res.json({
      success: true,
      data: {
        ...solution,
        codes: codesRes.rows,
      },
    });
  } catch (error) {
    next(error);
  }
};
"""

# Write all files
backend_root = "d:/coding_platfrom/backend"
for path, content in files.items():
    full_path = os.path.join(backend_root, path)
    os.makedirs(os.path.dirname(full_path), exist_ok=True)
    with open(full_path, "w", encoding="utf-8") as f:
        f.write(content)

print("Backend session, question, execution, solutions controllers created successfully!")
