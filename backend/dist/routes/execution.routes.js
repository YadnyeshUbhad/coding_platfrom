"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const execution_controller_1 = require("../controllers/execution.controller");
const auth_1 = require("../middleware/auth");
const rateLimiter_1 = require("../middleware/rateLimiter");
const auditLog_1 = require("../middleware/auditLog");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
router.post('/run', rateLimiter_1.executionLimiter, execution_controller_1.runCode);
router.post('/submit', rateLimiter_1.executionLimiter, (0, auditLog_1.logAuditAction)('submit_code', 'submission'), execution_controller_1.submitCode);
exports.default = router;
//# sourceMappingURL=execution.routes.js.map