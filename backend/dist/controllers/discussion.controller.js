"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.upvoteThread = exports.pinThread = exports.createReply = exports.createThread = exports.getThreads = void 0;
const pool_1 = require("../db/pool");
const getThreads = async (req, res, next) => {
    const { id: questionId } = req.params;
    const { session_id } = req.query;
    try {
        const threadsRes = await (0, pool_1.query)(`SELECT dt.id, dt.title, dt.body, dt.is_pinned, dt.is_answered, dt.upvotes, dt.created_at, u.full_name, r.name as role
       FROM discussion_threads dt
       JOIN users u ON u.id = dt.user_id
       JOIN roles r ON r.id = u.role_id
       WHERE dt.question_id = $1 AND (dt.session_id = $2 OR dt.session_id IS NULL)
       ORDER BY dt.is_pinned DESC, dt.created_at DESC`, [questionId, session_id || null]);
        const threads = threadsRes.rows;
        // Load replies for each thread
        for (const thread of threads) {
            const repliesRes = await (0, pool_1.query)(`SELECT dr.id, dr.body, dr.is_correct_answer, dr.upvotes, dr.created_at, u.full_name, r.name as role
         FROM discussion_replies dr
         JOIN users u ON u.id = dr.user_id
         JOIN roles r ON r.id = u.role_id
         WHERE dr.thread_id = $1
         ORDER BY dr.created_at ASC`, [thread.id]);
            thread.replies = repliesRes.rows;
        }
        res.json({ success: true, data: threads });
    }
    catch (error) {
        next(error);
    }
};
exports.getThreads = getThreads;
const createThread = async (req, res, next) => {
    const { id: questionId } = req.params;
    const { title, body, sessionId } = req.body;
    const userId = req.user.id;
    try {
        const threadRes = await (0, pool_1.query)(`INSERT INTO discussion_threads (question_id, session_id, user_id, title, body)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`, [questionId, sessionId || null, userId, title, body]);
        res.status(201).json({ success: true, data: threadRes.rows[0] });
    }
    catch (error) {
        next(error);
    }
};
exports.createThread = createThread;
const createReply = async (req, res, next) => {
    const { id: threadId } = req.params;
    const { body } = req.body;
    const userId = req.user.id;
    try {
        const replyRes = await (0, pool_1.query)(`INSERT INTO discussion_replies (thread_id, user_id, body)
       VALUES ($1, $2, $3) RETURNING *`, [threadId, userId, body]);
        res.status(201).json({ success: true, data: replyRes.rows[0] });
    }
    catch (error) {
        next(error);
    }
};
exports.createReply = createReply;
const pinThread = async (req, res, next) => {
    const { id } = req.params;
    try {
        await (0, pool_1.query)('UPDATE discussion_threads SET is_pinned = true WHERE id = $1', [id]);
        res.json({ success: true, message: 'Thread pinned' });
    }
    catch (error) {
        next(error);
    }
};
exports.pinThread = pinThread;
const upvoteThread = async (req, res, next) => {
    const { id } = req.params;
    try {
        await (0, pool_1.query)('UPDATE discussion_threads SET upvotes = upvotes + 1 WHERE id = $1', [id]);
        res.json({ success: true, message: 'Upvoted' });
    }
    catch (error) {
        next(error);
    }
};
exports.upvoteThread = upvoteThread;
//# sourceMappingURL=discussion.controller.js.map