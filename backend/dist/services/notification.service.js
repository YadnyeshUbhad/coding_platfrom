"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.notifySessionMembers = exports.createBulkNotifications = exports.createNotification = void 0;
const pool_1 = require("../db/pool");
const createNotification = async (userId, type, title, body, metadata = {}) => {
    await (0, pool_1.query)(`INSERT INTO notifications (user_id, type, title, body, metadata)
     VALUES ($1, $2, $3, $4, $5)`, [userId, type, title, body, JSON.stringify(metadata)]);
};
exports.createNotification = createNotification;
const createBulkNotifications = async (userIds, type, title, body, metadata = {}) => {
    if (userIds.length === 0)
        return;
    for (const id of userIds) {
        await (0, exports.createNotification)(id, type, title, body, metadata);
    }
};
exports.createBulkNotifications = createBulkNotifications;
const notifySessionMembers = async (sessionId, type, title, body, metadata = {}) => {
    const membersRes = await (0, pool_1.query)('SELECT user_id FROM session_members WHERE session_id = $1', [sessionId]);
    const userIds = membersRes.rows.map(r => r.user_id);
    await (0, exports.createBulkNotifications)(userIds, type, title, body, metadata);
};
exports.notifySessionMembers = notifySessionMembers;
//# sourceMappingURL=notification.service.js.map