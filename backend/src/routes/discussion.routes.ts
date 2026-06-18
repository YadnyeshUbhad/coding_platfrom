import { Router } from 'express';
import {
  getThreads,
  createThread,
  createReply,
  pinThread,
  upvoteThread,
} from '../controllers/discussion.controller';
import { authenticate, authorize } from '../middleware/auth';
import { logAuditAction } from '../middleware/auditLog';

const router = Router();

router.use(authenticate);

// Discussion threads on a specific question
router.get('/:id/threads', getThreads);
router.post('/:id/threads', logAuditAction('create_thread', 'discussion'), createThread);

// Thread interactions
router.post('/threads/:id/replies', logAuditAction('create_reply', 'discussion'), createReply);
router.patch('/threads/:id/pin', authorize('staff', 'admin'), logAuditAction('pin_thread', 'discussion'), pinThread);
router.patch('/threads/:id/upvote', upvoteThread);

export default router;
