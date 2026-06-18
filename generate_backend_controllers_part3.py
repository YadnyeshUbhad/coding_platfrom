import os

files = {}

# 1. Submission Controller
files["src/controllers/submission.controller.ts"] = """import { Response, NextFunction } from 'express';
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
"""

# 2. Leaderboard Controller
files["src/controllers/leaderboard.controller.ts"] = """import { Response, NextFunction } from 'express';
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
"""

# 3. Analytics Controller
files["src/controllers/analytics.controller.ts"] = """import { Response, NextFunction } from 'express';
import { query } from '../db/pool';

export const getSessionAnalytics = async (req: any, res: Response, next: NextFunction) => {
  const { sessionId } = req.params;
  try {
    // 1. Solve counts per difficulty level
    const difficultyQuery = `
      SELECT q.difficulty, COUNT(DISTINCT s.question_id) as solved_count
      FROM submissions s
      JOIN questions q ON q.id = s.question_id
      WHERE s.session_id = $1 AND s.status = 'accepted'
      GROUP BY q.difficulty
    `;
    const diffRes = await query(difficultyQuery, [sessionId]);

    // 2. Submission trends (by status)
    const statusQuery = `
      SELECT status, COUNT(*) as count
      FROM submissions
      WHERE session_id = $1
      GROUP BY status
    `;
    const statusRes = await query(statusQuery, [sessionId]);

    // 3. Question breakdown stats
    const questionStats = await query(
      `SELECT q.title, q.difficulty,
         COUNT(s.id) as attempts,
         COUNT(CASE WHEN s.status = 'accepted' THEN 1 END) as solves,
         ROUND(COALESCE(COUNT(CASE WHEN s.status = 'accepted' THEN 1 END)::numeric / NULLIF(COUNT(s.id), 0), 0) * 100, 2) as success_rate
       FROM session_questions sq
       JOIN questions q ON q.id = sq.question_id
       LEFT JOIN submissions s ON s.session_question_id = sq.id
       WHERE sq.session_id = $1
       GROUP BY q.id, q.title, q.difficulty, sq.order_index
       ORDER BY sq.order_index ASC`,
      [sessionId]
    );

    res.json({
      success: true,
      data: {
        difficultyDistribution: diffRes.rows,
        submissionStatusDistribution: statusRes.rows,
        questionsBreakdown: questionStats.rows,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getQuestionAnalytics = async (req: any, res: Response, next: NextFunction) => {
  const { id } = req.params;
  try {
    const stats = await query(
      `SELECT 
         COUNT(id) as total_attempts,
         COUNT(CASE WHEN status = 'accepted' THEN 1 END) as total_solves,
         ROUND(COALESCE(COUNT(CASE WHEN status = 'accepted' THEN 1 END)::numeric / NULLIF(COUNT(id), 0), 0) * 100, 2) as success_rate,
         AVG(execution_time_ms)::integer as avg_execution_time
       FROM submissions
       WHERE question_id = $1`,
      [id]
    );

    res.json({ success: true, data: stats.rows[0] });
  } catch (error) {
    next(error);
  }
};

export const getStaffDashboardAnalytics = async (req: any, res: Response, next: NextFunction) => {
  const userId = req.user.id;
  try {
    const stats = await query(
      `SELECT
         (SELECT COUNT(*) FROM sessions WHERE staff_id = $1) as total_sessions,
         (SELECT COUNT(*) FROM sessions WHERE staff_id = $1 AND status = 'active') as active_sessions,
         (SELECT COUNT(DISTINCT sm.user_id) FROM session_members sm JOIN sessions s ON s.id = sm.session_id WHERE s.staff_id = $1) as active_students,
         (SELECT COUNT(s.id) FROM submissions s JOIN sessions ss ON ss.id = s.session_id WHERE ss.staff_id = $1) as total_submissions`,
      [userId]
    );

    res.json({ success: true, data: stats.rows[0] });
  } catch (error) {
    next(error);
  }
};
"""

# 4. Notification Controller
files["src/controllers/notification.controller.ts"] = """import { Response, NextFunction } from 'express';
import { query } from '../db/pool';
import { getPaginationParams } from '../utils/pagination';

export const getNotifications = async (req: any, res: Response, next: NextFunction) => {
  const { page, limit, offset } = getPaginationParams(req.query);
  const userId = req.user.id;
  try {
    const notifs = await query(
      `SELECT * FROM notifications 
       WHERE user_id = $1 
       ORDER BY is_read ASC, created_at DESC 
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );

    const countRes = await query('SELECT COUNT(*) FROM notifications WHERE user_id = $1', [userId]);
    const total = parseInt(countRes.rows[0].count, 10);

    res.json({
      success: true,
      data: notifs.rows,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
};

export const markRead = async (req: any, res: Response, next: NextFunction) => {
  const { id } = req.params;
  const userId = req.user.id;
  try {
    const updateRes = await query(
      'UPDATE notifications SET is_read = true WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, userId]
    );
    if (updateRes.rowCount === 0) {
      return res.status(404).json({ success: false, error: 'Notification not found' });
    }
    res.json({ success: true, message: 'Notification marked as read' });
  } catch (error) {
    next(error);
  }
};

export const markAllRead = async (req: any, res: Response, next: NextFunction) => {
  const userId = req.user.id;
  try {
    await query('UPDATE notifications SET is_read = true WHERE user_id = $1', [userId]);
    res.json({ success: true, message: 'All notifications marked as read' });
  } catch (error) {
    next(error);
  }
};

export const getUnreadCount = async (req: any, res: Response, next: NextFunction) => {
  const userId = req.user.id;
  try {
    const countRes = await query('SELECT COUNT(*)::integer as count FROM notifications WHERE user_id = $1 AND is_read = false', [userId]);
    res.json({ success: true, data: countRes.rows[0] });
  } catch (error) {
    next(error);
  }
};
"""

# 5. Discussion Controller
files["src/controllers/discussion.controller.ts"] = """import { Response, NextFunction } from 'express';
import { query } from '../db/pool';

export const getThreads = async (req: any, res: Response, next: NextFunction) => {
  const { id: questionId } = req.params;
  const { session_id } = req.query;

  try {
    const threadsRes = await query(
      `SELECT dt.id, dt.title, dt.body, dt.is_pinned, dt.is_answered, dt.upvotes, dt.created_at, u.full_name, r.name as role
       FROM discussion_threads dt
       JOIN users u ON u.id = dt.user_id
       JOIN roles r ON r.id = u.role_id
       WHERE dt.question_id = $1 AND (dt.session_id = $2 OR dt.session_id IS NULL)
       ORDER BY dt.is_pinned DESC, dt.created_at DESC`,
      [questionId, session_id || null]
    );

    const threads = threadsRes.rows;

    // Load replies for each thread
    for (const thread of threads) {
      const repliesRes = await query(
        `SELECT dr.id, dr.body, dr.is_correct_answer, dr.upvotes, dr.created_at, u.full_name, r.name as role
         FROM discussion_replies dr
         JOIN users u ON u.id = dr.user_id
         JOIN roles r ON r.id = u.role_id
         WHERE dr.thread_id = $1
         ORDER BY dr.created_at ASC`,
        [thread.id]
      );
      thread.replies = repliesRes.rows;
    }

    res.json({ success: true, data: threads });
  } catch (error) {
    next(error);
  }
};

export const createThread = async (req: any, res: Response, next: NextFunction) => {
  const { id: questionId } = req.params;
  const { title, body, sessionId } = req.body;
  const userId = req.user.id;

  try {
    const threadRes = await query(
      `INSERT INTO discussion_threads (question_id, session_id, user_id, title, body)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [questionId, sessionId || null, userId, title, body]
    );

    res.status(201).json({ success: true, data: threadRes.rows[0] });
  } catch (error) {
    next(error);
  }
};

export const createReply = async (req: any, res: Response, next: NextFunction) => {
  const { id: threadId } = req.params;
  const { body } = req.body;
  const userId = req.user.id;

  try {
    const replyRes = await query(
      `INSERT INTO discussion_replies (thread_id, user_id, body)
       VALUES ($1, $2, $3) RETURNING *`,
      [threadId, userId, body]
    );

    res.status(201).json({ success: true, data: replyRes.rows[0] });
  } catch (error) {
    next(error);
  }
};

export const pinThread = async (req: any, res: Response, next: NextFunction) => {
  const { id } = req.params;
  try {
    await query('UPDATE discussion_threads SET is_pinned = true WHERE id = $1', [id]);
    res.json({ success: true, message: 'Thread pinned' });
  } catch (error) {
    next(error);
  }
};

export const upvoteThread = async (req: any, res: Response, next: NextFunction) => {
  const { id } = req.params;
  try {
    await query('UPDATE discussion_threads SET upvotes = upvotes + 1 WHERE id = $1', [id]);
    res.json({ success: true, message: 'Upvoted' });
  } catch (error) {
    next(error);
  }
};
"""

# 6. Collection Controller
files["src/controllers/collection.controller.ts"] = """import { Response, NextFunction } from 'express';
import { query } from '../db/pool';

export const getCollections = async (req: any, res: Response, next: NextFunction) => {
  const userId = req.user.id;
  try {
    const cols = await query(
      `SELECT qc.*, COUNT(cq.question_id)::integer as question_count
       FROM question_collections qc
       LEFT JOIN collection_questions cq ON cq.collection_id = qc.id
       WHERE qc.created_by = $1 OR qc.is_shared = true
       GROUP BY qc.id
       ORDER BY qc.name ASC`,
      [userId]
    );
    res.json({ success: true, data: cols.rows });
  } catch (error) {
    next(error);
  }
};

export const createCollection = async (req: any, res: Response, next: NextFunction) => {
  const { name, description, isShared } = req.body;
  const userId = req.user.id;
  try {
    const colRes = await query(
      `INSERT INTO question_collections (created_by, name, description, is_shared)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [userId, name, description || null, isShared || false]
    );
    res.json({ success: true, data: colRes.rows[0] });
  } catch (error) {
    next(error);
  }
};

export const deleteCollection = async (req: any, res: Response, next: NextFunction) => {
  const { id } = req.params;
  const userId = req.user.id;
  try {
    const resDelete = await query(
      'DELETE FROM question_collections WHERE id = $1 AND created_by = $2 RETURNING id',
      [id, userId]
    );
    if (resDelete.rowCount === 0) {
      return res.status(404).json({ success: false, error: 'Collection not found' });
    }
    res.json({ success: true, message: 'Collection deleted successfully' });
  } catch (error) {
    next(error);
  }
};

export const addQuestion = async (req: any, res: Response, next: NextFunction) => {
  const { id: collectionId } = req.params;
  const { questionId, orderIndex } = req.body;
  try {
    await query(
      `INSERT INTO collection_questions (collection_id, question_id, order_index)
       VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
      [collectionId, questionId, orderIndex || 0]
    );
    res.json({ success: true, message: 'Question added to collection' });
  } catch (error) {
    next(error);
  }
};

export const removeQuestion = async (req: any, res: Response, next: NextFunction) => {
  const { id: collectionId, qid } = req.params;
  try {
    await query(
      'DELETE FROM collection_questions WHERE collection_id = $1 AND question_id = $2',
      [collectionId, qid]
    );
    res.json({ success: true, message: 'Question removed from collection' });
  } catch (error) {
    next(error);
  }
};

export const getCollectionQuestions = async (req: any, res: Response, next: NextFunction) => {
  const { id: collectionId } = req.params;
  try {
    const questions = await query(
      `SELECT q.id, q.title, q.difficulty, cq.order_index 
       FROM collection_questions cq
       JOIN questions q ON q.id = cq.question_id
       WHERE cq.collection_id = $1
       ORDER BY cq.order_index ASC`,
      [collectionId]
    );
    res.json({ success: true, data: questions.rows });
  } catch (error) {
    next(error);
  }
};
"""

# 7. Profile Controller
files["src/controllers/profile.controller.ts"] = """import { Response, NextFunction } from 'express';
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
"""

# Write all files
backend_root = "d:/coding_platfrom/backend"
for path, content in files.items():
    full_path = os.path.join(backend_root, path)
    os.makedirs(os.path.dirname(full_path), exist_ok=True)
    with open(full_path, "w", encoding="utf-8") as f:
        f.write(content)

print("Remaining backend controllers created successfully!")
