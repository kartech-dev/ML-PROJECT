"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.connectMongo = connectMongo;
exports.disconnectMongo = disconnectMongo;
const mongoose_1 = __importDefault(require("mongoose"));
const env_1 = require("./env");
const logger_1 = require("../utils/logger");
async function connectMongo() {
    try {
        mongoose_1.default.set('strictQuery', false);
        await mongoose_1.default.connect(env_1.env.MONGO_URI, {
            serverSelectionTimeoutMS: 5000,
            socketTimeoutMS: 45000,
        });
        logger_1.logger.info('✅ MongoDB connected');
        mongoose_1.default.connection.on('error', (err) => {
            logger_1.logger.error({ err }, 'MongoDB connection error');
        });
        mongoose_1.default.connection.on('disconnected', () => {
            logger_1.logger.warn('MongoDB disconnected — attempting reconnect');
        });
    }
    catch (err) {
        logger_1.logger.error({ err }, '❌ MongoDB connection failed');
        process.exit(1);
    }
}
async function disconnectMongo() {
    await mongoose_1.default.disconnect();
    logger_1.logger.info('MongoDB disconnected gracefully');
}
//# sourceMappingURL=mongo.js.map