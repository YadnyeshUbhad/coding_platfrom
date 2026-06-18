import { Router } from 'express';
import {
  createSession,
  getSessions,
  getSession,
  updateSession,
  archiveSession,
  regenerateCode,
  joinSession,
  getSessionMembers,
  leaveSession,
} from '../controllers/session.controller';
import { authenticate, authorize } from '../middleware/auth';
import { logAuditAction } from '../middleware/auditLog';

const router = Router();

router.use(authenticate);

// Staff/Admin session management
router.post('/', authorize('staff', 'admin'), logAuditAction('create_session', 'session'), createSession);
router.get('/', getSessions);
router.get('/:id', getSession);
router.put('/:id', authorize('staff', 'admin'), logAuditAction('update_session', 'session'), updateSession);
router.patch('/:id/archive', authorize('staff', 'admin'), logAuditAction('archive_session', 'session'), archiveSession);
router.post('/:id/regenerate-code', authorize('staff', 'admin'), logAuditAction('regenerate_session_code', 'session'), regenerateCode);
router.get('/:id/members', authorize('staff', 'admin'), getSessionMembers);

// Student actions
router.post('/join', authorize('student'), logAuditAction('join_session', 'session'), joinSession);
router.delete('/:id/leave', authorize('student'), logAuditAction('leave_session', 'session'), leaveSession);

export default router;
