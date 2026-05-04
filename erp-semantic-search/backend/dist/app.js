"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createApp = createApp;
require("express-async-errors");
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const compression_1 = __importDefault(require("compression"));
const morgan_1 = __importDefault(require("morgan"));
const api_1 = require("@bull-board/api");
const bullMQAdapter_1 = require("@bull-board/api/bullMQAdapter");
const express_2 = require("@bull-board/express");
const search_routes_1 = __importDefault(require("./routes/search.routes"));
const sync_routes_1 = __importDefault(require("./routes/sync.routes"));
const health_routes_1 = __importDefault(require("./routes/health.routes"));
const errorHandler_1 = require("./middleware/errorHandler");
const queue_1 = require("./workers/queue");
const env_1 = require("./config/env");
const redis_1 = require("./config/redis");
function createApp() {
    const app = (0, express_1.default)();
    // ── Security ───────────────────────────────────────────────────
    app.use((0, helmet_1.default)());
    app.use((0, cors_1.default)({
        origin: env_1.env.NODE_ENV === 'production'
            ? process.env.FRONTEND_URL ?? 'http://localhost:5173'
            : '*',
        credentials: true,
    }));
    // ── Parsing & Compression ─────────────────────────────────────
    app.use((0, compression_1.default)());
    app.use(express_1.default.json({ limit: '10mb' }));
    app.use(express_1.default.urlencoded({ extended: true }));
    // ── Logging ───────────────────────────────────────────────────
    if (env_1.env.NODE_ENV !== 'test') {
        app.use((0, morgan_1.default)(env_1.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
    }
    // ── Bull Board (Queue Dashboard) ──────────────────────────────
    if ((0, redis_1.isRedisAvailable)()) {
        const serverAdapter = new express_2.ExpressAdapter();
        serverAdapter.setBasePath('/admin/queues');
        (0, api_1.createBullBoard)({
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            queues: [new bullMQAdapter_1.BullMQAdapter(queue_1.syncQueue), new bullMQAdapter_1.BullMQAdapter(queue_1.embeddingQueue)],
            serverAdapter,
        });
        app.use('/admin/queues', serverAdapter.getRouter());
    }
    // ── API Routes ────────────────────────────────────────────────
    app.use('/api/health', health_routes_1.default);
    app.use('/api/search', search_routes_1.default);
    app.use('/api/sync', sync_routes_1.default);
    // ── 404 ──────────────────────────────────────────────────────
    app.use((_req, res) => {
        res.status(404).json({ error: 'Route not found' });
    });
    // ── Error Handler (must be last) ──────────────────────────────
    app.use(errorHandler_1.errorHandler);
    return app;
}
//# sourceMappingURL=app.js.map