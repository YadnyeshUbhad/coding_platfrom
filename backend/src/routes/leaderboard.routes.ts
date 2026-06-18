import { Router } from 'express';
import { getLeaderboard } from '../controllers/leaderboard.controller';
import { authenticate } from '../middleware/auth';
import { requireSessionMembership } from '../middleware/sessionIsolation';

const router = Router({ mergeParams: true });

router.use(authenticate, requireSessionMembership);
router.get('/', getLeaderboard);

export default router;
