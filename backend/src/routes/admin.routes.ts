import { Router } from 'express';
import {
  getDashboard,
  getUsers,
  createStaff,
  updateStaff,
  toggleUserStatus,
  deleteUser,
  getAuditLogs,
  exportReport,
} from '../controllers/admin.controller';
import { authenticate, authorize } from '../middleware/auth';
import { logAuditAction } from '../middleware/auditLog';

const router = Router();

// All admin routes require authentication + admin role
router.use(authenticate, authorize('admin'));

router.get('/dashboard', getDashboard);
router.get('/users', getUsers);
router.post('/staff', logAuditAction('create_staff', 'user'), createStaff);
router.put('/staff/:id', logAuditAction('update_staff', 'user'), updateStaff);
router.patch('/users/:id/status', logAuditAction('toggle_user_status', 'user'), toggleUserStatus);
router.delete('/users/:id', logAuditAction('delete_user', 'user'), deleteUser);
router.get('/audit-logs', getAuditLogs);
router.get('/reports/export', exportReport);

export default router;
