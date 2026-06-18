"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCategories = exports.deleteQuestion = exports.updateQuestion = exports.getQuestion = exports.createQuestion = exports.getQuestions = void 0;
const pool_1 = require("../db/pool");
const slug_1 = require("../utils/slug");
const pagination_1 = require("../utils/pagination");
const getQuestions = async (req, res, next) => {
    const { page, limit, offset, search, sortBy, sortOrder } = (0, pagination_1.getPaginationParams)(req.query);
    const { difficulty, categoryId, status } = req.query;
    const userId = req.user.id;
    const role = req.user.role;
    try {
        let qString = `
      SELECT q.id, q.title, q.slug, q.difficulty, q.tags, q.version, q.is_shared, q.created_at, qc.name as category_name
      FROM questions q
      LEFT JOIN question_categories qc ON qc.id = q.category_id
      WHERE (q.title ILIKE $1 OR q.description ILIKE $1)
    `;
        const params = [`%${search}%`];
        // Staff sees shared questions or questions they created themselves
        if (role === 'staff') {
            qString += ' AND (q.created_by = $2 OR q.is_shared = true)';
            params.push(userId);
        }
        if (difficulty) {
            params.push(difficulty);
            qString += ` AND q.difficulty = $${params.length}`;
        }
        if (categoryId) {
            params.push(categoryId);
            qString += ` AND q.category_id = $${params.length}`;
        }
        if (status && role === 'admin') {
            params.push(status);
            qString += ` AND q.status = $${params.length}`;
        }
        qString += ` ORDER BY q.${sortBy} ${sortOrder}`;
        const countRes = await (0, pool_1.query)(`SELECT COUNT(*) FROM (${qString}) as temp`, params);
        const total = parseInt(countRes.rows[0].count, 10);
        params.push(limit, offset);
        qString += ` LIMIT $${params.length - 1} OFFSET $${params.length}`;
        const questions = await (0, pool_1.query)(qString, params);
        res.json({
            success: true,
            data: {
                questions: questions.rows,
            },
            meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
        });
    }
    catch (error) {
        next(error);
    }
};
exports.getQuestions = getQuestions;
const createQuestion = async (req, res, next) => {
    const { title, description, constraints, input_format, output_format, difficulty, category_id, tags, time_limit_ms, memory_limit_mb, is_shared, visible_test_cases, hidden_test_cases } = req.body;
    const userId = req.user.id;
    try {
        const slug = (0, slug_1.generateSlug)(title) + '-' + Math.floor(Math.random() * 1000);
        await (0, pool_1.query)('BEGIN');
        // 1. Insert question
        const questionRes = await (0, pool_1.query)(`INSERT INTO questions (created_by, title, slug, description, constraints, input_format, output_format, difficulty, category_id, tags, time_limit_ms, memory_limit_mb, is_shared, status, approval_status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, 'approved', 'approved') RETURNING *`, [userId, title, slug, description, constraints || null, input_format || null, output_format || null, difficulty, category_id || null, tags || [], time_limit_ms, memory_limit_mb, is_shared]);
        const question = questionRes.rows[0];
        // 2. Insert version details
        await (0, pool_1.query)(`INSERT INTO question_versions (question_id, version, title, description, constraints, input_format, output_format, difficulty, tags, changed_by)
       VALUES ($1, 1, $2, $3, $4, $5, $6, $7, $8, $9)`, [question.id, title, description, constraints || null, input_format || null, output_format || null, difficulty, tags || [], userId]);
        // 3. Insert visible test cases (max 3)
        if (visible_test_cases && Array.isArray(visible_test_cases)) {
            for (let i = 0; i < Math.min(3, visible_test_cases.length); i++) {
                const tc = visible_test_cases[i];
                await (0, pool_1.query)('INSERT INTO visible_test_cases (question_id, input, expected_output, explanation, order_index) VALUES ($1, $2, $3, $4, $5)', [question.id, tc.input, tc.expected_output, tc.explanation || null, i]);
            }
        }
        // 4. Insert hidden test cases (max 17)
        if (hidden_test_cases && Array.isArray(hidden_test_cases)) {
            for (let i = 0; i < Math.min(17, hidden_test_cases.length); i++) {
                const tc = hidden_test_cases[i];
                await (0, pool_1.query)('INSERT INTO hidden_test_cases (question_id, input, expected_output, order_index) VALUES ($1, $2, $3, $4)', [question.id, tc.input, tc.expected_output, i]);
            }
        }
        await (0, pool_1.query)('COMMIT');
        res.status(201).json({ success: true, data: question });
    }
    catch (error) {
        await (0, pool_1.query)('ROLLBACK');
        next(error);
    }
};
exports.createQuestion = createQuestion;
const getQuestion = async (req, res, next) => {
    const { id } = req.params;
    const userId = req.user.id;
    const role = req.user.role;
    try {
        const questionRes = await (0, pool_1.query)('SELECT * FROM questions WHERE id = $1', [id]);
        if (questionRes.rowCount === 0) {
            return res.status(404).json({ success: false, error: 'Question not found', code: 'NOT_FOUND' });
        }
        const question = questionRes.rows[0];
        // Verify access
        if (role === 'staff' && question.created_by !== userId && !question.is_shared) {
            return res.status(403).json({ success: false, error: 'Forbidden: Private question', code: 'FORBIDDEN' });
        }
        const visibleRes = await (0, pool_1.query)('SELECT * FROM visible_test_cases WHERE question_id = $1 ORDER BY order_index ASC', [id]);
        const hiddenRes = await (0, pool_1.query)('SELECT id, order_index FROM hidden_test_cases WHERE question_id = $1 ORDER BY order_index ASC', [id]);
        const result = {
            ...question,
            visible_test_cases: visibleRes.rows,
            hidden_test_cases: role === 'student' ? [] : hiddenRes.rows, // Students never see hidden case metadata/answers
        };
        res.json({ success: true, data: result });
    }
    catch (error) {
        next(error);
    }
};
exports.getQuestion = getQuestion;
const updateQuestion = async (req, res, next) => {
    const { id } = req.params;
    const { title, description, constraints, input_format, output_format, difficulty, category_id, tags, time_limit_ms, memory_limit_mb, is_shared, visible_test_cases, hidden_test_cases } = req.body;
    const userId = req.user.id;
    try {
        const questionCheck = await (0, pool_1.query)('SELECT created_by, version FROM questions WHERE id = $1', [id]);
        if (questionCheck.rowCount === 0) {
            return res.status(404).json({ success: false, error: 'Question not found', code: 'NOT_FOUND' });
        }
        if (req.user.role !== 'admin' && questionCheck.rows[0].created_by !== userId) {
            return res.status(403).json({ success: false, error: 'Forbidden: You did not create this question', code: 'FORBIDDEN' });
        }
        const newVersion = questionCheck.rows[0].version + 1;
        await (0, pool_1.query)('BEGIN');
        // 1. Update question
        await (0, pool_1.query)(`UPDATE questions
       SET title = $1, description = $2, constraints = $3, input_format = $4, output_format = $5, difficulty = $6, category_id = $7, tags = $8, time_limit_ms = $9, memory_limit_mb = $10, is_shared = $11, version = $12, updated_at = NOW()
       WHERE id = $13`, [title, description, constraints || null, input_format || null, output_format || null, difficulty, category_id || null, tags || [], time_limit_ms, memory_limit_mb, is_shared, newVersion, id]);
        // 2. Insert version details
        await (0, pool_1.query)(`INSERT INTO question_versions (question_id, version, title, description, constraints, input_format, output_format, difficulty, tags, changed_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`, [id, newVersion, title, description, constraints || null, input_format || null, output_format || null, difficulty, tags || [], userId]);
        // 3. Re-insert test cases
        await (0, pool_1.query)('DELETE FROM visible_test_cases WHERE question_id = $1', [id]);
        if (visible_test_cases && Array.isArray(visible_test_cases)) {
            for (let i = 0; i < Math.min(3, visible_test_cases.length); i++) {
                const tc = visible_test_cases[i];
                await (0, pool_1.query)('INSERT INTO visible_test_cases (question_id, input, expected_output, explanation, order_index) VALUES ($1, $2, $3, $4, $5)', [id, tc.input, tc.expected_output, tc.explanation || null, i]);
            }
        }
        await (0, pool_1.query)('DELETE FROM hidden_test_cases WHERE question_id = $1', [id]);
        if (hidden_test_cases && Array.isArray(hidden_test_cases)) {
            for (let i = 0; i < Math.min(17, hidden_test_cases.length); i++) {
                const tc = hidden_test_cases[i];
                await (0, pool_1.query)('INSERT INTO hidden_test_cases (question_id, input, expected_output, order_index) VALUES ($1, $2, $3, $4)', [id, tc.input, tc.expected_output, i]);
            }
        }
        await (0, pool_1.query)('COMMIT');
        res.json({ success: true, message: 'Question updated successfully' });
    }
    catch (error) {
        await (0, pool_1.query)('ROLLBACK');
        next(error);
    }
};
exports.updateQuestion = updateQuestion;
const deleteQuestion = async (req, res, next) => {
    const { id } = req.params;
    const userId = req.user.id;
    try {
        const qCheck = await (0, pool_1.query)('SELECT created_by FROM questions WHERE id = $1', [id]);
        if (qCheck.rowCount === 0) {
            return res.status(404).json({ success: false, error: 'Question not found', code: 'NOT_FOUND' });
        }
        if (req.user.role !== 'admin' && qCheck.rows[0].created_by !== userId) {
            return res.status(403).json({ success: false, error: 'Forbidden', code: 'FORBIDDEN' });
        }
        // Check if published to active sessions
        const sessionCheck = await (0, pool_1.query)(`SELECT count(*) FROM session_questions sq
       JOIN sessions s ON s.id = sq.session_id
       WHERE sq.question_id = $1 AND s.status = 'active'`, [id]);
        if (parseInt(sessionCheck.rows[0].count, 10) > 0) {
            return res.status(400).json({ success: false, error: 'Question is currently published in active sessions and cannot be deleted', code: 'QUESTION_PUBLISHED' });
        }
        await (0, pool_1.query)('DELETE FROM questions WHERE id = $1', [id]);
        res.json({ success: true, message: 'Question deleted successfully' });
    }
    catch (error) {
        next(error);
    }
};
exports.deleteQuestion = deleteQuestion;
const getCategories = async (req, res, next) => {
    try {
        const cats = await (0, pool_1.query)('SELECT id, name, slug FROM question_categories ORDER BY name ASC');
        res.json({ success: true, data: cats.rows });
    }
    catch (error) {
        next(error);
    }
};
exports.getCategories = getCategories;
//# sourceMappingURL=question.controller.js.map