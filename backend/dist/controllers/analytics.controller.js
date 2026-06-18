"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getStaffDashboardAnalytics = exports.getQuestionAnalytics = exports.getSessionAnalytics = void 0;
const pool_1 = require("../db/pool");
const getSessionAnalytics = async (req, res, next) => {
    const { sessionId } = req.params;
    try {
        // 1. Solve counts per difficulty level
        const difficultyQuery = `
      SELECT q.difficulty, COUNT(DISTINCT s.question_id) as solved_count
      FROM submissions s
      JOIN questions q ON q.id = s.question_id
      WHERE s.session_id = $1 AND s.status = 'accepted'
      GROUP BY q.difficulty
    `;
        const diffRes = await (0, pool_1.query)(difficultyQuery, [sessionId]);
        // 2. Submission trends (by status)
        const statusQuery = `
      SELECT status, COUNT(*) as count
      FROM submissions
      WHERE session_id = $1
      GROUP BY status
    `;
        const statusRes = await (0, pool_1.query)(statusQuery, [sessionId]);
        // 3. Question breakdown stats
        const questionStats = await (0, pool_1.query)(`SELECT q.title, q.difficulty,
         COUNT(s.id) as attempts,
         COUNT(CASE WHEN s.status = 'accepted' THEN 1 END) as solves,
         ROUND(COALESCE(COUNT(CASE WHEN s.status = 'accepted' THEN 1 END)::numeric / NULLIF(COUNT(s.id), 0), 0) * 100, 2) as success_rate
       FROM session_questions sq
       JOIN questions q ON q.id = sq.question_id
       LEFT JOIN submissions s ON s.session_question_id = sq.id
       WHERE sq.session_id = $1
       GROUP BY q.id, q.title, q.difficulty, sq.order_index
       ORDER BY sq.order_index ASC`, [sessionId]);
        res.json({
            success: true,
            data: {
                difficultyDistribution: diffRes.rows,
                submissionStatusDistribution: statusRes.rows,
                questionsBreakdown: questionStats.rows,
            },
        });
    }
    catch (error) {
        next(error);
    }
};
exports.getSessionAnalytics = getSessionAnalytics;
const getQuestionAnalytics = async (req, res, next) => {
    const { id } = req.params;
    try {
        const stats = await (0, pool_1.query)(`SELECT 
         COUNT(id) as total_attempts,
         COUNT(CASE WHEN status = 'accepted' THEN 1 END) as total_solves,
         ROUND(COALESCE(COUNT(CASE WHEN status = 'accepted' THEN 1 END)::numeric / NULLIF(COUNT(id), 0), 0) * 100, 2) as success_rate,
         AVG(execution_time_ms)::integer as avg_execution_time
       FROM submissions
       WHERE question_id = $1`, [id]);
        res.json({ success: true, data: stats.rows[0] });
    }
    catch (error) {
        next(error);
    }
};
exports.getQuestionAnalytics = getQuestionAnalytics;
const getStaffDashboardAnalytics = async (req, res, next) => {
    const userId = req.user.id;
    try {
        const stats = await (0, pool_1.query)(`SELECT
         (SELECT COUNT(*) FROM sessions WHERE staff_id = $1) as total_sessions,
         (SELECT COUNT(*) FROM sessions WHERE staff_id = $1 AND status = 'active') as active_sessions,
         (SELECT COUNT(DISTINCT sm.user_id) FROM session_members sm JOIN sessions s ON s.id = sm.session_id WHERE s.staff_id = $1) as active_students,
         (SELECT COUNT(s.id) FROM submissions s JOIN sessions ss ON ss.id = s.session_id WHERE ss.staff_id = $1) as total_submissions`, [userId]);
        res.json({ success: true, data: stats.rows[0] });
    }
    catch (error) {
        next(error);
    }
};
exports.getStaffDashboardAnalytics = getStaffDashboardAnalytics;
//# sourceMappingURL=analytics.controller.js.map