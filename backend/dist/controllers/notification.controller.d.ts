import { Response, NextFunction } from 'express';
export declare const getNotifications: (req: any, res: Response, next: NextFunction) => Promise<void>;
export declare const markRead: (req: any, res: Response, next: NextFunction) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const markAllRead: (req: any, res: Response, next: NextFunction) => Promise<void>;
export declare const getUnreadCount: (req: any, res: Response, next: NextFunction) => Promise<void>;
//# sourceMappingURL=notification.controller.d.ts.map