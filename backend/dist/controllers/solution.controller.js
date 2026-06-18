"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSolution = exports.createOrUpdateSolution = void 0;
const pool_1 = require("../db/pool");
const createOrUpdateSolution = async (req, res, next) => {
    const { sessionId, qid } = req.params;
    const { explanation, approach, timeComplexity, spaceComplexity, isPublished, codes } = req.body;
    const userId = req.user.id;
    try {
        // Verify staff has access
        const sessionRes = await (0, pool_1.query)('SELECT staff_id FROM sessions WHERE id = $1', [sessionId]);
        if (sessionRes.rowCount === 0 || sessionRes.rows[0].staff_id !== userId) {
            return res.status(403).json({ success: false, error: 'Session not found or unauthorized', code: 'FORBIDDEN' });
        }
        await (0, pool_1.query)('BEGIN');
        // 1. Upsert Solution
        const solRes = await (0, pool_1.query)(`INSERT INTO solutions (question_id, session_question_id, published_by, explanation, approach, time_complexity, space_complexity, is_published, published_at)
       VALUES ($1, (SELECT id FROM session_questions WHERE session_id = $2 AND question_id = $1), $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (question_id, session_question_id) DO UPDATE SET
         explanation = EXCLUDED.explanation,
         approach = EXCLUDED.approach,
         time_complexity = EXCLUDED.time_complexity,
         space_complexity = EXCLUDED.space_complexity,
         is_published = EXCLUDED.is_published,
         published_at = EXCLUDED.published_at,
         updated_at = NOW()
       RETURNING id`, [qid, sessionId, userId, explanation, approach, timeComplexity, spaceComplexity, isPublished, isPublished ? new Date() : null]);
        const solId = solRes.rows[0].id;
        // 2. Re-create code references
        await (0, pool_1.query)('DELETE FROM solution_codes WHERE solution_id = $1', [solId]);
        if (codes && Array.isArray(codes)) {
            for (const item of codes) {
                await (0, pool_1.query)('INSERT INTO solution_codes (solution_id, language, code) VALUES ($1, $2, $3)', [solId, item.language, item.code]);
            }
        }
        await (0, pool_1.query)('COMMIT');
        res.json({ success: true, message: 'Solution updated successfully' });
    }
    catch (error) {
        await (0, pool_1.query)('ROLLBACK');
        next(error);
    }
};
exports.createOrUpdateSolution = createOrUpdateSolution;
const getSolution = async (req, res, next) => {
    const { sessionId, qid } = req.params;
    const role = req.user.role;
    try {
        let solQuery = `
      SELECT s.*, u.full_name as publisher_name 
      FROM solutions s
      JOIN users u ON u.id = s.published_by
      JOIN session_questions sq ON sq.id = s.session_question_id
      WHERE sq.session_id = $1 AND sq.question_id = $2
    `;
        const params = [sessionId, qid];
        if (role === 'student') {
            solQuery += ' AND s.is_published = true';
        }
        const solRes = await (0, pool_1.query)(solQuery, params);
        if (solRes.rowCount === 0) {
            return res.status(404).json({ success: false, error: 'Solution not found or not published', code: 'NOT_FOUND' });
        }
        const solution = solRes.rows[0];
        const codesRes = await (0, pool_1.query)('SELECT id, language, code FROM solution_codes WHERE solution_id = $1', [solution.id]);
        res.json({
            success: true,
            data: {
                ...solution,
                codes: codesRes.rows,
            },
        });
    }
    catch (error) {
        next(error);
    }
};
exports.getSolution = getSolution;
//# sourceMappingURL=solution.controller.js.map