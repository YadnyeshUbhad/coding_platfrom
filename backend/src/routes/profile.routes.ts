import { Router } from 'express';
import {
  getProfile,
  updateProfile,
  getPublicProfile,
  getActivityCalendar,
} from '../controllers/profile.controller';
import { authenticate } from '../middleware/auth';
import { logAuditAction } from '../middleware/auditLog';

const router = Router();

router.use(authenticate);

router.get('/', getProfile);
router.put('/', logAuditAction('update_profile', 'user'), updateProfile);
router.get('/activity', getActivityCalendar);
router.get('/:id', getPublicProfile);

export default router;
