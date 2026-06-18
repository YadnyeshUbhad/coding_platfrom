"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.startScheduler = void 0;
const node_cron_1 = __importDefault(require("node-cron"));
const pool_1 = require("../db/pool");
const notification_service_1 = require("./notification.service");
const logger_1 = require("../utils/logger");
const startScheduler = () => {
    logger_1.logger.info('Scheduler service initialized.');
    node_cron_1.default.schedule('* * * * *', async () => {
        try {
            const now = new Date();
            // Find scheduled publications that need execution
            const publications = await (0, pool_1.query)(`SELECT sp.id, sp.session_question_id, sq.session_id, sq.question_id, q.title 
         FROM scheduled_publications sp
         JOIN session_questions sq ON sq.id = sp.session_question_id
         JOIN questions q ON q.id = sq.question_id
         WHERE sp.scheduled_at <= $1 AND sp.is_executed = false`, [now]);
            for (const pub of publications.rows) {
                // Start transaction
                await (0, pool_1.query)('BEGIN');
                // 1. Update session question status to published
                await (0, pool_1.query)("UPDATE session_questions SET status = 'published', published_at = NOW() WHERE id = $1", [pub.session_question_id]);
                // 2. Mark scheduled publication as executed
                await (0, pool_1.query)('UPDATE scheduled_publications SET is_executed = true, executed_at = NOW() WHERE id = $1', [pub.id]);
                await (0, pool_1.query)('COMMIT');
                // 3. Notify session members
                await (0, notification_service_1.notifySessionMembers)(pub.session_id, 'new_question', 'New Question Published', `The question "${pub.title}" is now available to solve.`, { questionId: pub.question_id, sessionId: pub.session_id });
                logger_1.logger.info(`Automatically published scheduled question ${pub.question_id} to session ${pub.session_id}`);
            }
        }
        catch (error) {
            await (0, pool_1.query)('ROLLBACK');
            logger_1.logger.error('Scheduler execution error:', error);
        }
    });
};
exports.startScheduler = startScheduler;
//# sourceMappingURL=scheduler.service.js.map