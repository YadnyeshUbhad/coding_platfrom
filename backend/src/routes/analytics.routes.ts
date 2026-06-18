import { Router } from 'express';
import {
  getSessionAnalytics,
  getQuestionAnalytics,
  getStaffDashboardAnalytics,
} from '../controllers/analytics.controller';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.use(authenticate, authorize('staff', 'admin'));

router.get('/staff', getStaffDashboardAnalytics);
router.get('/sessions/:sessionId', getSessionAnalytics);
router.get('/questions/:id', getQuestionAnalytics);

export default router;
