"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authorize = exports.authenticate = void 0;
const jwt_1 = require("../utils/jwt");
const pool_1 = require("../db/pool");
const authenticate = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ success: false, error: 'Unauthorized: Missing token', code: 'TOKEN_MISSING' });
    }
    const token = authHeader.split(' ')[1];
    try {
        const payload = (0, jwt_1.verifyAccessToken)(token);
        // Check if user is active
        const userRes = await (0, pool_1.query)('SELECT is_active FROM users WHERE id = $1', [payload.userId]);
        if (userRes.rowCount === 0 || !userRes.rows[0].is_active) {
            return res.status(401).json({ success: false, error: 'Unauthorized: User is inactive', code: 'USER_INACTIVE' });
        }
        req.user = {
            id: payload.userId,
            email: payload.email,
            role: payload.role,
        };
        next();
    }
    catch (error) {
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({ success: false, error: 'Token expired', code: 'TOKEN_EXPIRED' });
        }
        return res.status(401).json({ success: false, error: 'Unauthorized: Invalid token', code: 'TOKEN_INVALID' });
    }
};
exports.authenticate = authenticate;
const authorize = (...roles) => {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({ success: false, error: 'Forbidden: Insufficient permissions', code: 'FORBIDDEN' });
        }
        next();
    };
};
exports.authorize = authorize;
//# sourceMappingURL=auth.js.map