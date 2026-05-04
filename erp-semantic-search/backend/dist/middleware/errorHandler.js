"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = errorHandler;
const logger_1 = require("../utils/logger");
function errorHandler(err, req, res, _next) {
    const statusCode = err.statusCode ?? 500;
    const isOperational = err.isOperational ?? false;
    const exposeMessage = statusCode < 500 || process.env.NODE_ENV !== 'production';
    logger_1.logger.error({
        err,
        method: req.method,
        url: req.url,
        statusCode,
    }, `${isOperational ? 'Operational' : 'Unexpected'} error`);
    res.status(statusCode).json({
        error: {
            message: exposeMessage ? err.message : 'Internal server error',
            ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }),
        },
    });
}
//# sourceMappingURL=errorHandler.js.map