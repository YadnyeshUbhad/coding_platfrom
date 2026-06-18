import { Router } from 'express';
import {
  publishQuestion,
  unpublishQuestion,
  getSessionQuestions,
} from '../controllers/sessionQuestion.controller';
import { authenticate, authorize } from '../middleware/auth';
import { requireSessionMembership } from '../middleware/sessionIsolation';
import { logAuditAction } from '../middleware/auditLog';

const router = Router({ mergeParams: true });

router.use(authenticate);

// GET questions in a session — students must be members
router.get('/', requireSessionMembership, getSessionQuestions);

// Staff only — publish/unpublish questions
router.post('/', authorize('staff', 'admin'), logAuditAction('publish_question', 'session_question'), publishQuestion);
router.delete('/:qid', authorize('staff', 'admin'), logAuditAction('unpublish_question', 'session_question'), unpublishQuestion);

export default router;
