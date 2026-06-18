import { Response, NextFunction } from 'express';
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
