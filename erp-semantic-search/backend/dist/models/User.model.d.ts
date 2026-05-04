import { Document, Model } from 'mongoose';
export interface ICachedUser {
    erpName: string;
    fullName: string;
    roles: string[];
    token: string;
    expiresAt: Date;
}
export interface ICachedUserDoc extends ICachedUser, Document {
}
export declare const CachedUserModel: Model<ICachedUserDoc>;
//# sourceMappingURL=User.model.d.ts.map