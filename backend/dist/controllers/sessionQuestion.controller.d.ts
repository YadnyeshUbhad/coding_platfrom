import { Response, NextFunction } from 'express';
export declare const publishQuestion: (req: any, res: Response, next: NextFunction) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const unpublishQuestion: (req: any, res: Response, next: NextFunction) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const getSessionQuestions: (req: any, res: Response, next: NextFunction) => Promise<void>;
//# sourceMappingURL=sessionQuestion.controller.d.ts.map