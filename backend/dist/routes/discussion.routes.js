"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const discussion_controller_1 = require("../controllers/discussion.controller");
const auth_1 = require("../middleware/auth");
const auditLog_1 = require("../middleware/auditLog");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
// Discussion threads on a specific question
router.get('/:id/threads', discussion_controller_1.getThreads);
router.post('/:id/threads', (0, auditLog_1.logAuditAction)('create_thread', 'discussion'), discussion_controller_1.createThread);
// Thread interactions
router.post('/threads/:id/replies', (0, auditLog_1.logAuditAction)('create_reply', 'discussion'), discussion_controller_1.createReply);
router.patch('/threads/:id/pin', (0, auth_1.authorize)('staff', 'admin'), (0, auditLog_1.logAuditAction)('pin_thread', 'discussion'), discussion_controller_1.pinThread);
router.patch('/threads/:id/upvote', discussion_controller_1.upvoteThread);
exports.default = router;
//# sourceMappingURL=discussion.routes.js.map