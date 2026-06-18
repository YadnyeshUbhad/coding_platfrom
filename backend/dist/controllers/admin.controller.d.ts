import { Response, NextFunction } from 'express';
export declare const getDashboard: (req: any, res: Response, next: NextFunction) => Promise<void>;
export declare const getUsers: (req: any, res: Response, next: NextFunction) => Promise<void>;
export declare const createStaff: (req: any, res: Response, next: NextFunction) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const updateStaff: (req: any, res: Response, next: NextFunction) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const toggleUserStatus: (req: any, res: Response, next: NextFunction) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const deleteUser: (req: any, res: Response, next: NextFunction) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const getAuditLogs: (req: any, res: Response, next: NextFunction) => Promise<void>;
export declare const exportReport: (req: any, res: Response, next: NextFunction) => Promise<void>;
//# sourceMappingURL=admin.controller.d.ts.map