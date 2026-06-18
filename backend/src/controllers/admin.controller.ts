import { Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { query } from '../db/pool';
import { env } from '../config/env';
import { getPaginationParams } from '../utils/pagination';

export const getDashboard = async (req: any, res: Response, next: NextFunction) => {
  try {
    const statsQuery = `
      SELECT 
        (SELECT COUNT(*) FROM users u JOIN roles r ON r.id = u.role_id WHERE r.name = 'student') as "totalStudents",
        (SELECT COUNT(*) FROM users u JOIN roles r ON r.id = u.role_id WHERE r.name = 'staff') as "totalStaff",
        (SELECT COUNT(*) FROM sessions) as "totalSessions",
        (SELECT COUNT(*) FROM questions) as "totalQuestions",
        (SELECT COUNT(*) FROM submissions) as "totalSubmissions",
        (SELECT COUNT(*) FROM sessions WHERE status = 'active') as "activeSessions"
    `;

    const stats = await query(statsQuery);
    res.json({
      success: true,
      data: stats.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

export const getUsers = async (req: any, res: Response, next: NextFunction) => {
  const { page, limit, offset, search, sortBy, sortOrder } = getPaginationParams(req.query);
  const { role } = req.query;

  try {
    let qString = `
      SELECT u.id, u.email, u.full_name, u.is_active, u.is_email_verified, u.institution, u.created_at, r.name as role
      FROM users u
      JOIN roles r ON r.id = u.role_id
      WHERE (u.email ILIKE $1 OR u.full_name ILIKE $1)
    `;
    const params: any[] = [`%${search}%`];

    if (role) {
      params.push(role);
      qString += ` AND r.name = $${params.length}`;
    }

    qString += ` ORDER BY ${sortBy === 'role' ? 'r.name' : `u.${sortBy}`} ${sortOrder}`;
    
    // Count total rows
    const countRes = await query(`SELECT COUNT(*) FROM (${qString}) as temp`, params);
    const total = parseInt(countRes.rows[0].count, 10);

    params.push(limit, offset);
    qString += ` LIMIT $${params.length - 1} OFFSET $${params.length}`;

    const users = await query(qString, params);
    res.json({
      success: true,
      data: users.rows,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
};

export const createStaff = async (req: any, res: Response, next: NextFunction) => {
  const { email, password, full_name, institution, phone } = req.body;
  try {
    const userExists = await query('SELECT id FROM users WHERE email = $1', [email]);
    if (userExists.rowCount > 0) {
      return res.status(400).json({ success: false, error: 'Email already registered', code: 'EMAIL_EXISTS' });
    }

    const roleRes = await query("SELECT id FROM roles WHERE name = 'staff'");
    const roleId = roleRes.rows[0].id;

    const passwordHash = await bcrypt.hash(password, env.BCRYPT_ROUNDS);

    const newStaff = await query(
      `INSERT INTO users (email, password_hash, full_name, role_id, institution, phone, is_email_verified)
       VALUES ($1, $2, $3, $4, $5, $6, true) RETURNING id, email, full_name`,
      [email, passwordHash, full_name, roleId, institution || null, phone || null]
    );

    res.status(201).json({
      success: true,
      data: newStaff.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

export const updateStaff = async (req: any, res: Response, next: NextFunction) => {
  const { id } = req.params;
  const { full_name, institution, phone, is_active } = req.body;

  try {
    const updateRes = await query(
      `UPDATE users 
       SET full_name = $1, institution = $2, phone = $3, is_active = $4, updated_at = NOW()
       WHERE id = $5 RETURNING id, email, full_name, is_active`,
      [full_name, institution || null, phone || null, is_active, id]
    );

    if (updateRes.rowCount === 0) {
      return res.status(404).json({ success: false, error: 'Staff user not found', code: 'NOT_FOUND' });
    }

    res.json({
      success: true,
      data: updateRes.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

export const toggleUserStatus = async (req: any, res: Response, next: NextFunction) => {
  const { id } = req.params;
  const { is_active } = req.body;

  try {
    const resUpdate = await query(
      'UPDATE users SET is_active = $1, updated_at = NOW() WHERE id = $2 RETURNING id, is_active',
      [is_active, id]
    );

    if (resUpdate.rowCount === 0) {
      return res.status(404).json({ success: false, error: 'User not found', code: 'NOT_FOUND' });
    }

    res.json({ success: true, data: resUpdate.rows[0] });
  } catch (error) {
    next(error);
  }
};

export const deleteUser = async (req: any, res: Response, next: NextFunction) => {
  const { id } = req.params;
  try {
    // Soft delete: set active to false and anonymize email
    const rand = Math.floor(Math.random() * 10000);
    const deleteRes = await query(
      `UPDATE users 
       SET is_active = false, email = email || '_deleted_' || $1, updated_at = NOW()
       WHERE id = $2 RETURNING id`,
      [rand, id]
    );

    if (deleteRes.rowCount === 0) {
      return res.status(404).json({ success: false, error: 'User not found', code: 'NOT_FOUND' });
    }

    res.json({ success: true, message: 'User deleted successfully' });
  } catch (error) {
    next(error);
  }
};

export const getAuditLogs = async (req: any, res: Response, next: NextFunction) => {
  const { page, limit, offset, search, sortBy, sortOrder } = getPaginationParams(req.query);
  try {
    let qString = `
      SELECT al.id, al.action, al.resource_type, al.resource_id, al.details, al.ip_address, al.user_agent, al.created_at, u.full_name as user_name
      FROM audit_logs al
      LEFT JOIN users u ON u.id = al.user_id
      WHERE (al.action ILIKE $1 OR al.resource_type ILIKE $1 OR u.full_name ILIKE $1)
    `;
    const params: any[] = [`%${search}%`];
    qString += ` ORDER BY al.${sortBy} ${sortOrder}`;

    const countRes = await query(`SELECT COUNT(*) FROM (${qString}) as temp`, params);
    const total = parseInt(countRes.rows[0].count, 10);

    params.push(limit, offset);
    qString += ` LIMIT $${params.length - 1} OFFSET $${params.length}`;

    const logs = await query(qString, params);
    res.json({
      success: true,
      data: logs.rows,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
};

export const exportReport = async (req: any, res: Response, next: NextFunction) => {
  try {
    const sessionsRes = await query(
      `SELECT s.title, u.full_name as staff_name, s.join_code, s.status, s.submission_mode, s.created_at
       FROM sessions s
       JOIN users u ON u.id = s.staff_id`
    );

    let csvContent = 'Session Title,Created By,Join Code,Status,Mode,Created At\r\n';
    sessionsRes.rows.forEach((row: any) => {
      csvContent += `"${row.title}","${row.staff_name}","${row.join_code}","${row.status}","${row.submission_mode}","${row.created_at}"\r\n`;
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=sessions_report.csv');
    res.send(csvContent);
  } catch (error) {
    next(error);
  }
};
