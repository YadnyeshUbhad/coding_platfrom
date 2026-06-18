import { Response, NextFunction } from 'express';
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
      "UPDATE sessions SET status = 'archived', updated_at = NOW() WHERE id = $1 AND staff_id = $2 RETURNING id",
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
