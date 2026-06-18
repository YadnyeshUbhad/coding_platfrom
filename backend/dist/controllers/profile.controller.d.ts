import { Response, NextFunction } from 'express';
export declare const getProfile: (req: any, res: Response, next: NextFunction) => Promise<void>;
export declare const updateProfile: (req: any, res: Response, next: NextFunction) => Promise<void>;
export declare const getPublicProfile: (req: any, res: Response, next: NextFunction) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const getActivityCalendar: (req: any, res: Response, next: NextFunction) => Promise<void>;
//# sourceMappingURL=profile.controller.d.ts.map