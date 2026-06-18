import { Router } from 'express';
import { runCode, submitCode } from '../controllers/execution.controller';
import { authenticate } from '../middleware/auth';
import { executionLimiter } from '../middleware/rateLimiter';
import { logAuditAction } from '../middleware/auditLog';

const router = Router();

router.use(authenticate);

router.post('/run', executionLimiter, runCode);
router.post('/submit', executionLimiter, logAuditAction('submit_code', 'submission'), submitCode);

export default router;
