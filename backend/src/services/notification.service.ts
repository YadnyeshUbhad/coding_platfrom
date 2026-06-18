import { query } from '../db/pool';

export const createNotification = async (userId: string, type: string, title: string, body: string, metadata: object = {}) => {
  await query(
    `INSERT INTO notifications (user_id, type, title, body, metadata)
     VALUES ($1, $2, $3, $4, $5)`,
    [userId, type, title, body, JSON.stringify(metadata)]
  );
};

export const createBulkNotifications = async (userIds: string[], type: string, title: string, body: string, metadata: object = {}) => {
  if (userIds.length === 0) return;
  for (const id of userIds) {
    await createNotification(id, type, title, body, metadata);
  }
};

export const notifySessionMembers = async (sessionId: string, type: string, title: string, body: string, metadata: object = {}) => {
  const membersRes = await query('SELECT user_id FROM session_members WHERE session_id = $1', [sessionId]);
  const userIds = membersRes.rows.map(r => r.user_id);
  await createBulkNotifications(userIds, type, title, body, metadata);
};
