"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.submitCode = exports.runCode = void 0;
const pool_1 = require("../db/pool");
const judge0_service_1 = require("../services/judge0.service");
const leaderboard_service_1 = require("../services/leaderboard.service");
const achievement_service_1 = require("../services/achievement.service");
const runCode = async (req, res, next) => {
    const { code, language, questionId, sessionId } = req.body;
    try {
        // Get visible test cases for checking
        const tcRes = await (0, pool_1.query)('SELECT id, input, expected_output, explanation FROM visible_test_cases WHERE question_id = $1 ORDER BY order_index ASC', [questionId]);
        const testCases = tcRes.rows;
        if (testCases.length === 0) {
            return res.status(400).json({ success: false, error: 'No visible test cases defined for this question' });
        }
        const results = [];
        for (const tc of testCases) {
            const exec = await (0, judge0_service_1.submitToJudge0)(code, language, tc.input, tc.expected_output, 2000, 256);
            results.push({
                status: (0, judge0_service_1.mapJudgeStatus)(exec.status.id),
                input: tc.input,
                expected: tc.expected_output,
                actual: exec.stdout,
                error_message: exec.compile_output || exec.stderr || exec.message,
                execution_time_ms: exec.time ? Math.round(parseFloat(exec.time) * 1000) : 0,
                memory_used_kb: exec.memory || 0,
            });
        }
        res.json({ success: true, data: { results } });
    }
    catch (error) {
        next(error);
    }
};
exports.runCode = runCode;
const submitCode = async (req, res, next) => {
    const { code, language, questionId, sessionId } = req.body;
    const userId = req.user.id;
    try {
        // 1. Fetch time and memory limits
        const qRes = await (0, pool_1.query)('SELECT time_limit_ms, memory_limit_mb, difficulty FROM questions WHERE id = $1', [questionId]);
        if (qRes.rowCount === 0) {
            return res.status(404).json({ success: false, error: 'Question not found' });
        }
        const { time_limit_ms, memory_limit_mb, difficulty } = qRes.rows[0];
        // 2. Fetch all test cases (both visible and hidden)
        const visibleRes = await (0, pool_1.query)('SELECT input, expected_output, false as is_hidden FROM visible_test_cases WHERE question_id = $1', [questionId]);
        const hiddenRes = await (0, pool_1.query)('SELECT input, expected_output, true as is_hidden FROM hidden_test_cases WHERE question_id = $1', [questionId]);
        const allCases = [...visibleRes.rows, ...hiddenRes.rows];
        if (allCases.length === 0) {
            return res.status(400).json({ success: false, error: 'Test cases not defined for this question' });
        }
        let passedCount = 0;
        let overallStatus = 'accepted';
        let failedTestCase = null;
        let maxTimeMs = 0;
        let maxMemoryKb = 0;
        // Run tests
        for (let i = 0; i < allCases.length; i++) {
            const tc = allCases[i];
            const exec = await (0, judge0_service_1.submitToJudge0)(code, language, tc.input, tc.expected_output, time_limit_ms, memory_limit_mb);
            const mapped = (0, judge0_service_1.mapJudgeStatus)(exec.status.id);
            const execTime = exec.time ? Math.round(parseFloat(exec.time) * 1000) : 0;
            const execMem = exec.memory || 0;
            maxTimeMs = Math.max(maxTimeMs, execTime);
            maxMemoryKb = Math.max(maxMemoryKb, execMem);
            if (mapped === 'accepted') {
                passedCount++;
            }
            else {
                if (overallStatus === 'accepted') {
                    overallStatus = mapped;
                    failedTestCase = {
                        number: i + 1,
                        isHidden: tc.is_hidden,
                        status: mapped,
                        input: tc.is_hidden ? null : tc.input,
                        expected: tc.is_hidden ? null : tc.expected_output,
                        actual: tc.is_hidden ? null : exec.stdout || exec.stderr || exec.message,
                        error_message: exec.compile_output || exec.stderr || exec.message,
                    };
                }
            }
        }
        const score = Math.round((passedCount / allCases.length) * 100);
        await (0, pool_1.query)('BEGIN');
        // 3. Create submission record
        const subRes = await (0, pool_1.query)(`INSERT INTO submissions (user_id, question_id, session_id, language, code, status, score, total_test_cases, passed_test_cases, execution_time_ms, memory_used_kb, error_message)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING id`, [userId, questionId, sessionId || null, language, code, overallStatus, score, allCases.length, passedCount, maxTimeMs, maxMemoryKb, failedTestCase?.error_message || null]);
        const subId = subRes.rows[0].id;
        // 4. Update the best submission flag
        const bestRes = await (0, pool_1.query)('SELECT id, score FROM submissions WHERE user_id = $1 AND question_id = $2 AND is_best = true', [userId, questionId]);
        let isBest = false;
        if (bestRes.rowCount === 0 || score > bestRes.rows[0].score) {
            isBest = true;
            await (0, pool_1.query)('UPDATE submissions SET is_best = false WHERE user_id = $1 AND question_id = $2', [userId, questionId]);
            await (0, pool_1.query)('UPDATE submissions SET is_best = true WHERE id = $1', [subId]);
        }
        await (0, pool_1.query)('COMMIT');
        // 5. Update leaderboard and award achievements asynchronously
        if (sessionId) {
            await (0, leaderboard_service_1.updateLeaderboardEntry)(sessionId, userId, difficulty, overallStatus === 'accepted');
            await (0, achievement_service_1.checkAndAwardAchievements)(userId, sessionId);
        }
        res.json({
            success: true,
            data: {
                submissionId: subId,
                status: overallStatus,
                passed: passedCount,
                total: allCases.length,
                score,
                executionTime: maxTimeMs,
                memoryUsed: maxMemoryKb,
                isBest,
                failedTestCase,
            },
        });
    }
    catch (error) {
        await (0, pool_1.query)('ROLLBACK');
        next(error);
    }
};
exports.submitCode = submitCode;
//# sourceMappingURL=execution.controller.js.map