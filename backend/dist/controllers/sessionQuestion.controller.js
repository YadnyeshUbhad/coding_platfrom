"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSessionQuestions = exports.unpublishQuestion = exports.publishQuestion = void 0;
const pool_1 = require("../db/pool");
const notification_service_1 = require("../services/notification.service");
const publishQuestion = async (req, res, next) => {
    const { sessionId } = req.params;
    const { questionId, orderIndex, scheduledAt } = req.body;
    const userId = req.user.id;
    try {
        // Verify session ownership
        const sessionRes = await (0, pool_1.query)('SELECT title FROM sessions WHERE id = $1 AND staff_id = $2', [sessionId, userId]);
        if (sessionRes.rowCount === 0) {
            return res.status(403).json({ success: false, error: 'Session not found or unauthorized', code: 'FORBIDDEN' });
        }
        const sessionTitle = sessionRes.rows[0].title;
        const status = scheduledAt ? 'draft' : 'published';
        await (0, pool_1.query)('BEGIN');
        // 1. Insert session question
        const sqRes = await (0, pool_1.query)(`INSERT INTO session_questions (session_id, question_id, published_by, status, order_index, published_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (session_id, question_id) DO UPDATE SET 
         status = EXCLUDED.status, 
         order_index = EXCLUDED.order_index, 
         published_at = EXCLUDED.published_at
       RETURNING *`, [sessionId, questionId, userId, status, orderIndex || 0, scheduledAt ? null : new Date()]);
        const sq = sqRes.rows[0];
        // 2. Insert into scheduled publications if scheduled
        if (scheduledAt) {
            await (0, pool_1.query)(`INSERT INTO scheduled_publications (session_question_id, scheduled_at, created_by)
         VALUES ($1, $2, $3)`, [sq.id, new Date(scheduledAt), userId]);
        }
        await (0, pool_1.query)('COMMIT');
        // Send notifications instantly if published
        if (!scheduledAt) {
            const qRes = await (0, pool_1.query)('SELECT title FROM questions WHERE id = $1', [questionId]);
            const title = qRes.rows[0].title;
            await (0, notification_service_1.notifySessionMembers)(sessionId, 'new_question', 'New Question Published', `A new question "${title}" was published in your session "${sessionTitle}"`, { questionId, sessionId });
        }
        res.status(201).json({ success: true, data: sq });
    }
    catch (error) {
        await (0, pool_1.query)('ROLLBACK');
        next(error);
    }
};
exports.publishQuestion = publishQuestion;
const unpublishQuestion = async (req, res, next) => {
    const { sessionId, qid } = req.params;
    const userId = req.user.id;
    try {
        const sessionRes = await (0, pool_1.query)('SELECT id FROM sessions WHERE id = $1 AND staff_id = $2', [sessionId, userId]);
        if (sessionRes.rowCount === 0) {
            return res.status(403).json({ success: false, error: 'Session not found or unauthorized', code: 'FORBIDDEN' });
        }
        const deleteRes = await (0, pool_1.query)('DELETE FROM session_questions WHERE session_id = $1 AND question_id = $2 RETURNING id', [sessionId, qid]);
        if (deleteRes.rowCount === 0) {
            return res.status(404).json({ success: false, error: 'Question not published in this session', code: 'NOT_FOUND' });
        }
        res.json({ success: true, message: 'Question unpublished successfully' });
    }
    catch (error) {
        next(error);
    }
};
exports.unpublishQuestion = unpublishQuestion;
const getSessionQuestions = async (req, res, next) => {
    const { sessionId } = req.params;
    const role = req.user.role;
    const userId = req.user.id;
    try {
        let qString = '';
        const params = [sessionId];
        if (role === 'student') {
            // Students only see 'published' status and no hidden test cases
            qString = `
        SELECT q.id, q.title, q.slug, q.difficulty, q.tags, q.time_limit_ms, q.memory_limit_mb, q.description, q.constraints, q.input_format, q.output_format, sq.order_index, sq.published_at,
          (SELECT status FROM submissions WHERE question_id = q.id AND user_id = $2 AND session_id = $1 ORDER BY submitted_at DESC LIMIT 1) as submission_status
        FROM session_questions sq
        JOIN questions q ON q.id = sq.question_id
        WHERE sq.session_id = $1 AND sq.status = 'published'
        ORDER BY sq.order_index ASC
      `;
            params.push(userId);
        }
        else {
            // Staff see drafts, published, and schedules
            qString = `
        SELECT q.id, q.title, q.slug, q.difficulty, q.tags, q.created_at, sq.status, sq.order_index, sq.published_at,
          sp.scheduled_at, sp.is_executed
        FROM session_questions sq
        JOIN questions q ON q.id = sq.question_id
        LEFT JOIN scheduled_publications sp ON sp.session_question_id = sq.id
        WHERE sq.session_id = $1
        ORDER BY sq.order_index ASC
      `;
        }
        const result = await (0, pool_1.query)(qString, params);
        res.json({ success: true, data: result.rows });
    }
    catch (error) {
        next(error);
    }
};
exports.getSessionQuestions = getSessionQuestions;
//# sourceMappingURL=sessionQuestion.controller.js.map