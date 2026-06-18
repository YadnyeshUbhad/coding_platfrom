"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const solution_controller_1 = require("../controllers/solution.controller");
const auth_1 = require("../middleware/auth");
const sessionIsolation_1 = require("../middleware/sessionIsolation");
const auditLog_1 = require("../middleware/auditLog");
const router = (0, express_1.Router)({ mergeParams: true });
router.use(auth_1.authenticate, sessionIsolation_1.requireSessionMembership);
router.get('/', solution_controller_1.getSolution);
router.post('/', (0, auth_1.authorize)('staff', 'admin'), (0, auditLog_1.logAuditAction)('upsert_solution', 'solution'), solution_controller_1.createOrUpdateSolution);
exports.default = router;
//# sourceMappingURL=solution.routes.js.map