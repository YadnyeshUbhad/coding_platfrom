"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_routes_1 = __importDefault(require("./auth.routes"));
const admin_routes_1 = __importDefault(require("./admin.routes"));
const session_routes_1 = __importDefault(require("./session.routes"));
const question_routes_1 = __importDefault(require("./question.routes"));
const sessionQuestion_routes_1 = __importDefault(require("./sessionQuestion.routes"));
const execution_routes_1 = __importDefault(require("./execution.routes"));
const submission_routes_1 = __importDefault(require("./submission.routes"));
const leaderboard_routes_1 = __importDefault(require("./leaderboard.routes"));
const solution_routes_1 = __importDefault(require("./solution.routes"));
const analytics_routes_1 = __importDefault(require("./analytics.routes"));
const notification_routes_1 = __importDefault(require("./notification.routes"));
const discussion_routes_1 = __importDefault(require("./discussion.routes"));
const collection_routes_1 = __importDefault(require("./collection.routes"));
const profile_routes_1 = __importDefault(require("./profile.routes"));
const submission_controller_1 = require("../controllers/submission.controller");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// ─── Core auth & profile ────────────────────────────────────────────────────
router.use('/auth', auth_routes_1.default);
router.use('/profile', profile_routes_1.default);
// ─── Admin panel ─────────────────────────────────────────────────────────────
router.use('/admin', admin_routes_1.default);
// ─── Sessions ─────────────────────────────────────────────────────────────────
router.use('/sessions', session_routes_1.default);
// ─── Session-scoped sub-routes (mergeParams: true) ───────────────────────────
// Published questions in a session
router.use('/sessions/:sessionId/questions', sessionQuestion_routes_1.default);
// Session leaderboard
router.use('/sessions/:sessionId/leaderboard', leaderboard_routes_1.default);
// Session submissions (staff)
router.get('/sessions/:sessionId/submissions', auth_1.authenticate, (0, auth_1.authorize)('staff', 'admin'), submission_controller_1.getSessionSubmissions);
// Solution for a specific session question
router.use('/sessions/:sessionId/questions/:qid/solution', solution_routes_1.default);
// ─── Question bank ────────────────────────────────────────────────────────────
router.use('/questions', question_routes_1.default);
// ─── Discussion (mounted under /questions) ────────────────────────────────────
router.use('/questions', discussion_routes_1.default);
// ─── Code execution ───────────────────────────────────────────────────────────
router.use('/execute', execution_routes_1.default);
// ─── Submissions (own) ────────────────────────────────────────────────────────
router.use('/submissions', submission_routes_1.default);
// ─── Analytics ────────────────────────────────────────────────────────────────
router.use('/analytics', analytics_routes_1.default);
// ─── Notifications ────────────────────────────────────────────────────────────
router.use('/notifications', notification_routes_1.default);
// ─── Collections ─────────────────────────────────────────────────────────────
router.use('/collections', collection_routes_1.default);
exports.default = router;
//# sourceMappingURL=index.js.map