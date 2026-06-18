"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const sessionQuestion_controller_1 = require("../controllers/sessionQuestion.controller");
const auth_1 = require("../middleware/auth");
const sessionIsolation_1 = require("../middleware/sessionIsolation");
const auditLog_1 = require("../middleware/auditLog");
const router = (0, express_1.Router)({ mergeParams: true });
router.use(auth_1.authenticate);
// GET questions in a session — students must be members
router.get('/', sessionIsolation_1.requireSessionMembership, sessionQuestion_controller_1.getSessionQuestions);
// Staff only — publish/unpublish questions
router.post('/', (0, auth_1.authorize)('staff', 'admin'), (0, auditLog_1.logAuditAction)('publish_question', 'session_question'), sessionQuestion_controller_1.publishQuestion);
router.delete('/:qid', (0, auth_1.authorize)('staff', 'admin'), (0, auditLog_1.logAuditAction)('unpublish_question', 'session_question'), sessionQuestion_controller_1.unpublishQuestion);
exports.default = router;
//# sourceMappingURL=sessionQuestion.routes.js.map