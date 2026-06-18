import { Router } from 'express';
import {
  register,
  login,
  logout,
  refreshToken,
  forgotPassword,
  resetPassword,
  verifyEmail,
  changePassword,
  getMe,
} from '../controllers/auth.controller';
import { validate } from '../middleware/validate';
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
} from '../validators/auth.validators';
import { authenticate } from '../middleware/auth';
import { authLimiter } from '../middleware/rateLimiter';
import { logAuditAction } from '../middleware/auditLog';

const router = Router();

// Public auth routes (rate-limited)
router.post('/register', authLimiter, validate(registerSchema), logAuditAction('register', 'user'), register);
router.post('/login', authLimiter, validate(loginSchema), logAuditAction('login', 'user'), login);
router.post('/logout', authenticate, logAuditAction('logout', 'user'), logout);
router.post('/refresh', refreshToken);
router.post('/forgot-password', authLimiter, validate(forgotPasswordSchema), forgotPassword);
router.post('/reset-password', authLimiter, validate(resetPasswordSchema), resetPassword);
router.post('/verify-email', verifyEmail);
router.post('/change-password', authenticate, validate(changePasswordSchema), logAuditAction('change_password', 'user'), changePassword);
router.get('/me', authenticate, getMe);

export default router;
