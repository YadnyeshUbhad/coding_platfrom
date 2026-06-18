import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from './auth';
export declare const requireSessionMembership: (req: AuthenticatedRequest, res: Response, next: NextFunction) => Promise<void | Response<any, Record<string, any>>>;
//# sourceMappingURL=sessionIsolation.d.ts.map