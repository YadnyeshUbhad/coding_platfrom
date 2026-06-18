"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const admin_controller_1 = require("../controllers/admin.controller");
const auth_1 = require("../middleware/auth");
const auditLog_1 = require("../middleware/auditLog");
const router = (0, express_1.Router)();
// All admin routes require authentication + admin role
router.use(auth_1.authenticate, (0, auth_1.authorize)('admin'));
router.get('/dashboard', admin_controller_1.getDashboard);
router.get('/users', admin_controller_1.getUsers);
router.post('/staff', (0, auditLog_1.logAuditAction)('create_staff', 'user'), admin_controller_1.createStaff);
router.put('/staff/:id', (0, auditLog_1.logAuditAction)('update_staff', 'user'), admin_controller_1.updateStaff);
router.patch('/users/:id/status', (0, auditLog_1.logAuditAction)('toggle_user_status', 'user'), admin_controller_1.toggleUserStatus);
router.delete('/users/:id', (0, auditLog_1.logAuditAction)('delete_user', 'user'), admin_controller_1.deleteUser);
router.get('/audit-logs', admin_controller_1.getAuditLogs);
router.get('/reports/export', admin_controller_1.exportReport);
exports.default = router;
//# sourceMappingURL=admin.routes.js.map