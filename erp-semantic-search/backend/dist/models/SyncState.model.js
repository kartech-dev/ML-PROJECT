"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SyncStateModel = void 0;
const mongoose_1 = require("mongoose");
const SyncStateSchema = new mongoose_1.Schema({
    entityType: {
        type: String,
        enum: ['invoice', 'customer', 'order'],
        required: true,
        unique: true,
    },
    lastSyncedAt: { type: Date, default: new Date(0) },
    lastModifiedSince: { type: String, default: '1970-01-01 00:00:00' },
    totalSynced: { type: Number, default: 0 },
    lastError: { type: String },
    status: {
        type: String,
        enum: ['idle', 'running', 'failed'],
        default: 'idle',
    },
}, {
    timestamps: true,
    collection: 'sync_states',
});
exports.SyncStateModel = (0, mongoose_1.model)('SyncState', SyncStateSchema);
//# sourceMappingURL=SyncState.model.js.map