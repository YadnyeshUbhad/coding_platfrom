import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from './auth';
export declare const logAuditAction: (action: string, resourceType?: string) => (req: AuthenticatedRequest, res: Response, next: NextFunction) => Promise<void>;
//# sourceMappingURL=auditLog.d.ts.map