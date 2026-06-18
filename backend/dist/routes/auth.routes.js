"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_controller_1 = require("../controllers/auth.controller");
const validate_1 = require("../middleware/validate");
const auth_validators_1 = require("../validators/auth.validators");
const auth_1 = require("../middleware/auth");
const rateLimiter_1 = require("../middleware/rateLimiter");
const auditLog_1 = require("../middleware/auditLog");
const router = (0, express_1.Router)();
// Public auth routes (rate-limited)
router.post('/register', rateLimiter_1.authLimiter, (0, validate_1.validate)(auth_validators_1.registerSchema), (0, auditLog_1.logAuditAction)('register', 'user'), auth_controller_1.register);
router.post('/login', rateLimiter_1.authLimiter, (0, validate_1.validate)(auth_validators_1.loginSchema), (0, auditLog_1.logAuditAction)('login', 'user'), auth_controller_1.login);
router.post('/logout', auth_1.authenticate, (0, auditLog_1.logAuditAction)('logout', 'user'), auth_controller_1.logout);
router.post('/refresh', auth_controller_1.refreshToken);
router.post('/forgot-password', rateLimiter_1.authLimiter, (0, validate_1.validate)(auth_validators_1.forgotPasswordSchema), auth_controller_1.forgotPassword);
router.post('/reset-password', rateLimiter_1.authLimiter, (0, validate_1.validate)(auth_validators_1.resetPasswordSchema), auth_controller_1.resetPassword);
router.post('/verify-email', auth_controller_1.verifyEmail);
router.post('/change-password', auth_1.authenticate, (0, validate_1.validate)(auth_validators_1.changePasswordSchema), (0, auditLog_1.logAuditAction)('change_password', 'user'), auth_controller_1.changePassword);
router.get('/me', auth_1.authenticate, auth_controller_1.getMe);
exports.default = router;
//# sourceMappingURL=auth.routes.js.map