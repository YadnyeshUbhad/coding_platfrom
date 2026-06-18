"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const session_controller_1 = require("../controllers/session.controller");
const auth_1 = require("../middleware/auth");
const auditLog_1 = require("../middleware/auditLog");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
// Staff/Admin session management
router.post('/', (0, auth_1.authorize)('staff', 'admin'), (0, auditLog_1.logAuditAction)('create_session', 'session'), session_controller_1.createSession);
router.get('/', session_controller_1.getSessions);
router.get('/:id', session_controller_1.getSession);
router.put('/:id', (0, auth_1.authorize)('staff', 'admin'), (0, auditLog_1.logAuditAction)('update_session', 'session'), session_controller_1.updateSession);
router.patch('/:id/archive', (0, auth_1.authorize)('staff', 'admin'), (0, auditLog_1.logAuditAction)('archive_session', 'session'), session_controller_1.archiveSession);
router.post('/:id/regenerate-code', (0, auth_1.authorize)('staff', 'admin'), (0, auditLog_1.logAuditAction)('regenerate_session_code', 'session'), session_controller_1.regenerateCode);
router.get('/:id/members', (0, auth_1.authorize)('staff', 'admin'), session_controller_1.getSessionMembers);
// Student actions
router.post('/join', (0, auth_1.authorize)('student'), (0, auditLog_1.logAuditAction)('join_session', 'session'), session_controller_1.joinSession);
router.delete('/:id/leave', (0, auth_1.authorize)('student'), (0, auditLog_1.logAuditAction)('leave_session', 'session'), session_controller_1.leaveSession);
exports.default = router;
//# sourceMappingURL=session.routes.js.map