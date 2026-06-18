import { Router } from 'express';
import {
  getMySubmissions,
  getSubmission,
  getSessionSubmissions,
} from '../controllers/submission.controller';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.use(authenticate);

// Student: own submissions; Staff/Admin can also call this for session-scoped view
router.get('/', getMySubmissions);
router.get('/:id', getSubmission);

export default router;
