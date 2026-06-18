"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const leaderboard_controller_1 = require("../controllers/leaderboard.controller");
const auth_1 = require("../middleware/auth");
const sessionIsolation_1 = require("../middleware/sessionIsolation");
const router = (0, express_1.Router)({ mergeParams: true });
router.use(auth_1.authenticate, sessionIsolation_1.requireSessionMembership);
router.get('/', leaderboard_controller_1.getLeaderboard);
exports.default = router;
//# sourceMappingURL=leaderboard.routes.js.map