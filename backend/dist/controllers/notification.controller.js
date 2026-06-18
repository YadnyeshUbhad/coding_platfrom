"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getUnreadCount = exports.markAllRead = exports.markRead = exports.getNotifications = void 0;
const pool_1 = require("../db/pool");
const pagination_1 = require("../utils/pagination");
const getNotifications = async (req, res, next) => {
    const { page, limit, offset } = (0, pagination_1.getPaginationParams)(req.query);
    const userId = req.user.id;
    try {
        const notifs = await (0, pool_1.query)(`SELECT * FROM notifications 
       WHERE user_id = $1 
       ORDER BY is_read ASC, created_at DESC 
       LIMIT $2 OFFSET $3`, [userId, limit, offset]);
        const countRes = await (0, pool_1.query)('SELECT COUNT(*) FROM notifications WHERE user_id = $1', [userId]);
        const total = parseInt(countRes.rows[0].count, 10);
        res.json({
            success: true,
            data: notifs.rows,
            meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
        });
    }
    catch (error) {
        next(error);
    }
};
exports.getNotifications = getNotifications;
const markRead = async (req, res, next) => {
    const { id } = req.params;
    const userId = req.user.id;
    try {
        const updateRes = await (0, pool_1.query)('UPDATE notifications SET is_read = true WHERE id = $1 AND user_id = $2 RETURNING id', [id, userId]);
        if (updateRes.rowCount === 0) {
            return res.status(404).json({ success: false, error: 'Notification not found' });
        }
        res.json({ success: true, message: 'Notification marked as read' });
    }
    catch (error) {
        next(error);
    }
};
exports.markRead = markRead;
const markAllRead = async (req, res, next) => {
    const userId = req.user.id;
    try {
        await (0, pool_1.query)('UPDATE notifications SET is_read = true WHERE user_id = $1', [userId]);
        res.json({ success: true, message: 'All notifications marked as read' });
    }
    catch (error) {
        next(error);
    }
};
exports.markAllRead = markAllRead;
const getUnreadCount = async (req, res, next) => {
    const userId = req.user.id;
    try {
        const countRes = await (0, pool_1.query)('SELECT COUNT(*)::integer as count FROM notifications WHERE user_id = $1 AND is_read = false', [userId]);
        res.json({ success: true, data: countRes.rows[0] });
    }
    catch (error) {
        next(error);
    }
};
exports.getUnreadCount = getUnreadCount;
//# sourceMappingURL=notification.controller.js.map