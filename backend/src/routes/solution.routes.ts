import { Router } from 'express';
import { createOrUpdateSolution, getSolution } from '../controllers/solution.controller';
import { authenticate, authorize } from '../middleware/auth';
import { requireSessionMembership } from '../middleware/sessionIsolation';
import { logAuditAction } from '../middleware/auditLog';

const router = Router({ mergeParams: true });

router.use(authenticate, requireSessionMembership);

router.get('/', getSolution);
router.post('/', authorize('staff', 'admin'), logAuditAction('upsert_solution', 'solution'), createOrUpdateSolution);

export default router;
