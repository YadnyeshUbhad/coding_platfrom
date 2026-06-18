import { Response, NextFunction } from 'express';
export declare const getMySubmissions: (req: any, res: Response, next: NextFunction) => Promise<void>;
export declare const getSubmission: (req: any, res: Response, next: NextFunction) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const getSessionSubmissions: (req: any, res: Response, next: NextFunction) => Promise<Response<any, Record<string, any>> | undefined>;
//# sourceMappingURL=submission.controller.d.ts.map