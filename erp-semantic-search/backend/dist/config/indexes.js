"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ensureMongoIndexes = ensureMongoIndexes;
const Document_model_1 = require("../models/Document.model");
const SyncState_model_1 = require("../models/SyncState.model");
const User_model_1 = require("../models/User.model");
const logger_1 = require("../utils/logger");
async function ensureMongoIndexes() {
    try {
        await Promise.all([
            Document_model_1.SearchDocumentModel.createIndexes(),
            SyncState_model_1.SyncStateModel.createIndexes(),
            User_model_1.CachedUserModel.createIndexes(),
        ]);
        logger_1.logger.info('MongoDB indexes ready');
    }
    catch (err) {
        logger_1.logger.warn({ err }, 'MongoDB index initialisation failed');
    }
}
//# sourceMappingURL=indexes.js.map