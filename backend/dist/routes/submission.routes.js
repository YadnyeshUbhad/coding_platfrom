"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const submission_controller_1 = require("../controllers/submission.controller");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
// Student: own submissions; Staff/Admin can also call this for session-scoped view
router.get('/', submission_controller_1.getMySubmissions);
router.get('/:id', submission_controller_1.getSubmission);
exports.default = router;
//# sourceMappingURL=submission.routes.js.map