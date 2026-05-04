import { Request, Response, NextFunction } from 'express';
export interface AuthenticatedUser {
    name: string;
    roles: string[];
}
declare global {
    namespace Express {
        interface Request {
            user?: AuthenticatedUser;
        }
    }
}
export declare function authMiddleware(req: Request, res: Response, next: NextFunction): Promise<void>;
//# sourceMappingURL=auth.middleware.d.ts.map