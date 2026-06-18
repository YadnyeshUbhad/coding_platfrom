"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkAndAwardAchievements = void 0;
const pool_1 = require("../db/pool");
const notification_service_1 = require("./notification.service");
const checkAndAwardAchievements = async (userId, sessionId) => {
    try {
        // 1. Solves count
        const solvesRes = await (0, pool_1.query)(`SELECT COUNT(DISTINCT question_id) as count FROM submissions 
       WHERE user_id = $1 AND status = 'accepted'`, [userId]);
        const count = parseInt(solvesRes.rows[0].count, 10);
        const awardAchievement = async (slug) => {
            const achRes = await (0, pool_1.query)('SELECT id, name FROM achievements WHERE slug = $1', [slug]);
            if (achRes.rowCount > 0) {
                const achId = achRes.rows[0].id;
                const achName = achRes.rows[0].name;
                const insertRes = await (0, pool_1.query)(`INSERT INTO user_achievements (user_id, achievement_id, session_id)
           VALUES ($1, $2, $3)
           ON CONFLICT (user_id, achievement_id, session_id) DO NOTHING`, [userId, achId, sessionId]);
                if (insertRes.rowCount > 0) {
                    await (0, notification_service_1.createNotification)(userId, 'achievement_earned', 'Achievement Unlocked!', `Congratulations! You unlocked the "${achName}" badge.`, { slug, achievementId: achId });
                }
            }
        };
        if (count >= 1)
            await awardAchievement('first_solve');
        if (count >= 10)
            await awardAchievement('solve_10');
        if (count >= 50)
            await awardAchievement('solve_50');
        if (count >= 100)
            await awardAchievement('solve_100');
    }
    catch (error) {
        console.error('Failed to check achievements:', error);
    }
};
exports.checkAndAwardAchievements = checkAndAwardAchievements;
//# sourceMappingURL=achievement.service.js.map