"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMe = exports.changePassword = exports.verifyEmail = exports.resetPassword = exports.forgotPassword = exports.refreshToken = exports.logout = exports.login = exports.register = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const pool_1 = require("../db/pool");
const env_1 = require("../config/env");
const jwt_1 = require("../utils/jwt");
const crypto_1 = require("../utils/crypto");
const logger_1 = require("../utils/logger");
const email_service_1 = require("../services/email.service");
const register = async (req, res, next) => {
    const { email, password, full_name, role, institution, phone, bio } = req.body;
    try {
        // 1. Check if email exists
        const userExists = await (0, pool_1.query)('SELECT id FROM users WHERE email = $1', [email]);
        if (userExists.rowCount > 0) {
            return res.status(400).json({ success: false, error: 'Email already registered', code: 'EMAIL_EXISTS' });
        }
        // 2. Fetch role_id
        const roleRes = await (0, pool_1.query)('SELECT id FROM roles WHERE name = $1', [role]);
        if (roleRes.rowCount === 0) {
            return res.status(400).json({ success: false, error: 'Invalid role specified', code: 'INVALID_ROLE' });
        }
        const roleId = roleRes.rows[0].id;
        // 3. Hash password
        const passwordHash = await bcryptjs_1.default.hash(password, env_1.env.BCRYPT_ROUNDS);
        // 4. Insert user
        const newUser = await (0, pool_1.query)(`INSERT INTO users (email, password_hash, full_name, role_id, institution, phone, bio)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id, email, full_name`, [email, passwordHash, full_name, roleId, institution || null, phone || null, bio || null]);
        const userId = newUser.rows[0].id;
        // 5. Generate tokens
        const jwtPayload = { userId, email, role };
        const accessToken = (0, jwt_1.generateAccessToken)(jwtPayload);
        const refreshToken = (0, jwt_1.generateRefreshToken)(userId);
        // Save refresh token hash
        const tokenHash = (0, crypto_1.hashToken)(refreshToken);
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
        await (0, pool_1.query)('INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)', [userId, tokenHash, expiresAt]);
        // 6. Generate and send email verification token
        const verificationToken = (0, crypto_1.generateToken)();
        const verificationTokenHash = (0, crypto_1.hashToken)(verificationToken);
        const verificationExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
        await (0, pool_1.query)('INSERT INTO email_verifications (user_id, token_hash, expires_at) VALUES ($1, $2, $3)', [userId, verificationTokenHash, verificationExpiresAt]);
        (0, email_service_1.sendVerificationEmail)(email, full_name, verificationToken).catch((err) => {
            logger_1.logger.error(`Error sending email verification email to ${email}: ${err.message}`);
        });
        res.status(201).json({
            success: true,
            data: {
                accessToken,
                refreshToken,
                user: { id: userId, email, full_name, role },
            },
        });
    }
    catch (error) {
        next(error);
    }
};
exports.register = register;
const login = async (req, res, next) => {
    const { email, password } = req.body;
    try {
        const userRes = await (0, pool_1.query)(`SELECT u.id, u.email, u.password_hash, u.full_name, u.is_active, r.name as role 
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE u.email = $1`, [email]);
        if (userRes.rowCount === 0) {
            return res.status(401).json({ success: false, error: 'Invalid email or password', code: 'INVALID_CREDENTIALS' });
        }
        const user = userRes.rows[0];
        if (!user.is_active) {
            return res.status(401).json({ success: false, error: 'Account is deactivated', code: 'USER_DEACTIVATED' });
        }
        const isMatch = await bcryptjs_1.default.compare(password, user.password_hash);
        if (!isMatch) {
            return res.status(401).json({ success: false, error: 'Invalid email or password', code: 'INVALID_CREDENTIALS' });
        }
        const accessToken = (0, jwt_1.generateAccessToken)({ userId: user.id, email: user.email, role: user.role });
        const refreshToken = (0, jwt_1.generateRefreshToken)(user.id);
        const tokenHash = (0, crypto_1.hashToken)(refreshToken);
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        await (0, pool_1.query)('INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)', [user.id, tokenHash, expiresAt]);
        res.json({
            success: true,
            data: {
                accessToken,
                refreshToken,
                user: { id: user.id, email: user.email, full_name: user.full_name, role: user.role },
            },
        });
    }
    catch (error) {
        next(error);
    }
};
exports.login = login;
const logout = async (req, res, next) => {
    const { refreshToken } = req.body;
    try {
        if (refreshToken) {
            const tokenHash = (0, crypto_1.hashToken)(refreshToken);
            await (0, pool_1.query)('UPDATE refresh_tokens SET is_revoked = true WHERE token_hash = $1', [tokenHash]);
        }
        res.json({ success: true, message: 'Logged out successfully' });
    }
    catch (error) {
        next(error);
    }
};
exports.logout = logout;
const refreshToken = async (req, res, next) => {
    const { refreshToken } = req.body;
    if (!refreshToken) {
        return res.status(400).json({ success: false, error: 'Refresh token is required', code: 'REFRESH_TOKEN_REQUIRED' });
    }
    try {
        const payload = (0, jwt_1.verifyRefreshToken)(refreshToken);
        const tokenHash = (0, crypto_1.hashToken)(refreshToken);
        const tokenRes = await (0, pool_1.query)('SELECT id, is_revoked, expires_at FROM refresh_tokens WHERE token_hash = $1', [tokenHash]);
        if (tokenRes.rowCount === 0 || tokenRes.rows[0].is_revoked || new Date(tokenRes.rows[0].expires_at) < new Date()) {
            return res.status(401).json({ success: false, error: 'Invalid or expired refresh token', code: 'REFRESH_TOKEN_INVALID' });
        }
        // Revoke old token
        await (0, pool_1.query)('UPDATE refresh_tokens SET is_revoked = true WHERE id = $1', [tokenRes.rows[0].id]);
        // Fetch user details
        const userRes = await (0, pool_1.query)(`SELECT u.id, u.email, r.name as role FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE u.id = $1`, [payload.userId]);
        if (userRes.rowCount === 0) {
            return res.status(401).json({ success: false, error: 'User not found', code: 'USER_NOT_FOUND' });
        }
        const user = userRes.rows[0];
        const newAccessToken = (0, jwt_1.generateAccessToken)({ userId: user.id, email: user.email, role: user.role });
        const newRefreshToken = (0, jwt_1.generateRefreshToken)(user.id);
        const newHash = (0, crypto_1.hashToken)(newRefreshToken);
        const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        await (0, pool_1.query)('INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)', [user.id, newHash, expiresAt]);
        res.json({
            success: true,
            data: {
                accessToken: newAccessToken,
                refreshToken: newRefreshToken,
            },
        });
    }
    catch (error) {
        return res.status(401).json({ success: false, error: 'Invalid refresh token', code: 'REFRESH_TOKEN_INVALID' });
    }
};
exports.refreshToken = refreshToken;
const forgotPassword = async (req, res, next) => {
    const { email } = req.body;
    try {
        const userRes = await (0, pool_1.query)('SELECT id, full_name FROM users WHERE email = $1', [email]);
        if (userRes.rowCount > 0) {
            const user = userRes.rows[0];
            const token = (0, crypto_1.generateToken)();
            const tokenHash = (0, crypto_1.hashToken)(token);
            const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
            await (0, pool_1.query)('INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)', [user.id, tokenHash, expiresAt]);
            (0, email_service_1.sendPasswordResetEmail)(email, user.full_name, token).catch((err) => {
                logger_1.logger.error(`Error sending password reset email to ${email}: ${err.message}`);
            });
        }
        res.json({ success: true, message: 'If email exists, a password reset link has been sent.' });
    }
    catch (error) {
        next(error);
    }
};
exports.forgotPassword = forgotPassword;
const resetPassword = async (req, res, next) => {
    const { token, password } = req.body;
    try {
        const tokenHash = (0, crypto_1.hashToken)(token);
        const tokenRes = await (0, pool_1.query)('SELECT id, user_id, expires_at, is_used FROM password_reset_tokens WHERE token_hash = $1', [tokenHash]);
        if (tokenRes.rowCount === 0 || tokenRes.rows[0].is_used || new Date(tokenRes.rows[0].expires_at) < new Date()) {
            return res.status(400).json({ success: false, error: 'Invalid or expired password reset token', code: 'RESET_TOKEN_INVALID' });
        }
        const userId = tokenRes.rows[0].user_id;
        const passwordHash = await bcryptjs_1.default.hash(password, env_1.env.BCRYPT_ROUNDS);
        await (0, pool_1.query)('BEGIN');
        await (0, pool_1.query)('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [passwordHash, userId]);
        await (0, pool_1.query)('UPDATE password_reset_tokens SET is_used = true WHERE id = $3', [tokenRes.rows[0].id]);
        await (0, pool_1.query)('UPDATE refresh_tokens SET is_revoked = true WHERE user_id = $4', [userId]);
        await (0, pool_1.query)('COMMIT');
        res.json({ success: true, message: 'Password reset successful.' });
    }
    catch (error) {
        await (0, pool_1.query)('ROLLBACK');
        next(error);
    }
};
exports.resetPassword = resetPassword;
const verifyEmail = async (req, res, next) => {
    const { token } = req.body;
    try {
        const tokenHash = (0, crypto_1.hashToken)(token);
        const tokenRes = await (0, pool_1.query)('SELECT id, user_id, expires_at, is_used FROM email_verifications WHERE token_hash = $1', [tokenHash]);
        if (tokenRes.rowCount === 0 || tokenRes.rows[0].is_used || new Date(tokenRes.rows[0].expires_at) < new Date()) {
            return res.status(400).json({ success: false, error: 'Invalid or expired verification token', code: 'VERIFY_TOKEN_INVALID' });
        }
        const userId = tokenRes.rows[0].user_id;
        await (0, pool_1.query)('BEGIN');
        await (0, pool_1.query)('UPDATE users SET is_email_verified = true, updated_at = NOW() WHERE id = $1', [userId]);
        await (0, pool_1.query)('UPDATE email_verifications SET is_used = true WHERE id = $2', [tokenRes.rows[0].id]);
        await (0, pool_1.query)('COMMIT');
        res.json({ success: true, message: 'Email verified successfully.' });
    }
    catch (error) {
        await (0, pool_1.query)('ROLLBACK');
        next(error);
    }
};
exports.verifyEmail = verifyEmail;
const changePassword = async (req, res, next) => {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.id;
    try {
        const userRes = await (0, pool_1.query)('SELECT password_hash FROM users WHERE id = $1', [userId]);
        const user = userRes.rows[0];
        const isMatch = await bcryptjs_1.default.compare(currentPassword, user.password_hash);
        if (!isMatch) {
            return res.status(400).json({ success: false, error: 'Incorrect current password', code: 'PASSWORD_INCORRECT' });
        }
        const passwordHash = await bcryptjs_1.default.hash(newPassword, env_1.env.BCRYPT_ROUNDS);
        await (0, pool_1.query)('BEGIN');
        await (0, pool_1.query)('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [passwordHash, userId]);
        await (0, pool_1.query)('UPDATE refresh_tokens SET is_revoked = true WHERE user_id = $3', [userId]);
        await (0, pool_1.query)('COMMIT');
        res.json({ success: true, message: 'Password changed successfully.' });
    }
    catch (error) {
        await (0, pool_1.query)('ROLLBACK');
        next(error);
    }
};
exports.changePassword = changePassword;
const getMe = async (req, res, next) => {
    try {
        const userRes = await (0, pool_1.query)(`SELECT u.id, u.email, u.full_name, u.avatar_url, u.is_active, u.is_email_verified, r.name as role
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE u.id = $1`, [req.user.id]);
        if (userRes.rowCount === 0) {
            return res.status(404).json({ success: false, error: 'User not found', code: 'USER_NOT_FOUND' });
        }
        res.json({
            success: true,
            user: userRes.rows[0],
        });
    }
    catch (error) {
        next(error);
    }
};
exports.getMe = getMe;
//# sourceMappingURL=auth.controller.js.map