"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CachedUserModel = void 0;
const mongoose_1 = require("mongoose");
const CachedUserSchema = new mongoose_1.Schema({
    erpName: { type: String, required: true, unique: true },
    fullName: { type: String, default: '' },
    roles: { type: [String], default: [] },
    token: { type: String, required: true, index: true },
    expiresAt: { type: Date, required: true },
}, {
    timestamps: true,
    collection: 'cached_users',
});
// Auto-expire using MongoDB TTL index
CachedUserSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
exports.CachedUserModel = (0, mongoose_1.model)('CachedUser', CachedUserSchema);
//# sourceMappingURL=User.model.js.map