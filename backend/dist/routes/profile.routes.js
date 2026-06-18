"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const profile_controller_1 = require("../controllers/profile.controller");
const auth_1 = require("../middleware/auth");
const auditLog_1 = require("../middleware/auditLog");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
router.get('/', profile_controller_1.getProfile);
router.put('/', (0, auditLog_1.logAuditAction)('update_profile', 'user'), profile_controller_1.updateProfile);
router.get('/activity', profile_controller_1.getActivityCalendar);
router.get('/:id', profile_controller_1.getPublicProfile);
exports.default = router;
//# sourceMappingURL=profile.routes.js.map