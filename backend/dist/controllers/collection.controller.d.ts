import { Response, NextFunction } from 'express';
export declare const getCollections: (req: any, res: Response, next: NextFunction) => Promise<void>;
export declare const createCollection: (req: any, res: Response, next: NextFunction) => Promise<void>;
export declare const deleteCollection: (req: any, res: Response, next: NextFunction) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const addQuestion: (req: any, res: Response, next: NextFunction) => Promise<void>;
export declare const removeQuestion: (req: any, res: Response, next: NextFunction) => Promise<void>;
export declare const getCollectionQuestions: (req: any, res: Response, next: NextFunction) => Promise<void>;
//# sourceMappingURL=collection.controller.d.ts.map