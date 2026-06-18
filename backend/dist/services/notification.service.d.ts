export declare const createNotification: (userId: string, type: string, title: string, body: string, metadata?: object) => Promise<void>;
export declare const createBulkNotifications: (userIds: string[], type: string, title: string, body: string, metadata?: object) => Promise<void>;
export declare const notifySessionMembers: (sessionId: string, type: string, title: string, body: string, metadata?: object) => Promise<void>;
//# sourceMappingURL=notification.service.d.ts.map