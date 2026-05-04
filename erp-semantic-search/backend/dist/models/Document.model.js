"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SearchDocumentModel = void 0;
const mongoose_1 = require("mongoose");
const SearchDocumentSchema = new mongoose_1.Schema({
    erpId: { type: String, required: true, unique: true, index: true },
    type: { type: String, enum: ['invoice', 'customer', 'order'], required: true, index: true },
    title: { type: String, required: true },
    text: { type: String, required: true },
    metadata: { type: mongoose_1.Schema.Types.Mixed, default: {} },
    roles: { type: [String], default: [], index: true },
    checksum: { type: String, required: true },
    vectorId: { type: String, default: '' },
    embeddingStatus: {
        type: String,
        enum: ['pending', 'indexed', 'failed'],
        default: 'pending',
        index: true,
    },
}, {
    timestamps: true,
    collection: 'search_documents',
});
// Full-text search index for the keyword leg of hybrid search
SearchDocumentSchema.index({ title: 'text', text: 'text' }, { weights: { title: 3, text: 1 } });
// Compound index for role-filtered type queries
SearchDocumentSchema.index({ type: 1, roles: 1, updatedAt: -1 });
exports.SearchDocumentModel = (0, mongoose_1.model)('SearchDocument', SearchDocumentSchema);
//# sourceMappingURL=Document.model.js.map