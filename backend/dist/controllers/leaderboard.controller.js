"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getLeaderboard = void 0;
const pool_1 = require("../db/pool");
const getLeaderboard = async (req, res, next) => {
    const { sessionId } = req.params;
    try {
        const leaderboard = await (0, pool_1.query)(`SELECT le.id, le.rank, le.total_points, le.solved_count, le.accuracy, le.streak, u.id as user_id, u.full_name, u.avatar_url
       FROM leaderboard_entries le
       JOIN users u ON u.id = le.user_id
       WHERE le.session_id = $1
       ORDER BY le.total_points DESC, le.solved_count DESC, le.last_updated ASC`, [sessionId]);
        res.json({ success: true, data: leaderboard.rows });
    }
    catch (error) {
        next(error);
    }
};
exports.getLeaderboard = getLeaderboard;
//# sourceMappingURL=leaderboard.controller.js.map