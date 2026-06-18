import { Response, NextFunction } from 'express';
export declare const getQuestions: (req: any, res: Response, next: NextFunction) => Promise<void>;
export declare const createQuestion: (req: any, res: Response, next: NextFunction) => Promise<void>;
export declare const getQuestion: (req: any, res: Response, next: NextFunction) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const updateQuestion: (req: any, res: Response, next: NextFunction) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const deleteQuestion: (req: any, res: Response, next: NextFunction) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const getCategories: (req: any, res: Response, next: NextFunction) => Promise<void>;
//# sourceMappingURL=question.controller.d.ts.map