"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const analytics_controller_1 = require("../controllers/analytics.controller");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate, (0, auth_1.authorize)('staff', 'admin'));
router.get('/staff', analytics_controller_1.getStaffDashboardAnalytics);
router.get('/sessions/:sessionId', analytics_controller_1.getSessionAnalytics);
router.get('/questions/:id', analytics_controller_1.getQuestionAnalytics);
exports.default = router;
//# sourceMappingURL=analytics.routes.js.map