"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireSessionMembership = void 0;
const pool_1 = require("../db/pool");
const requireSessionMembership = async (req, res, next) => {
    const { sessionId } = req.params;
    const userId = req.user?.id;
    const role = req.user?.role;
    if (!sessionId || !userId) {
        return res.status(400).json({ success: false, error: 'Missing session or user parameters', code: 'BAD_REQUEST' });
    }
    // Staff and Admins bypass session membership checks for their own/all sessions
    if (role === 'admin') {
        return next();
    }
    try {
        if (role === 'staff') {
            const sessionRes = await (0, pool_1.query)('SELECT id FROM sessions WHERE id = $1 AND staff_id = $2', [sessionId, userId]);
            if (sessionRes.rowCount === 0) {
                return res.status(403).json({ success: false, error: 'Forbidden: You do not own this session', code: 'FORBIDDEN' });
            }
            return next();
        }
        // Students must be session members
        const memberRes = await (0, pool_1.query)('SELECT id FROM session_members WHERE session_id = $1 AND user_id = $2', [sessionId, userId]);
        if (memberRes.rowCount === 0) {
            return res.status(403).json({ success: false, error: 'Forbidden: You are not enrolled in this session', code: 'SESSION_NOT_MEMBER' });
        }
        next();
    }
    catch (error) {
        next(error);
    }
};
exports.requireSessionMembership = requireSessionMembership;
//# sourceMappingURL=sessionIsolation.js.map