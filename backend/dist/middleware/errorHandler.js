"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.asyncHandler = exports.errorHandler = void 0;
const errorHandler = (err, _req, res, _next) => {
    const statusCode = err.statusCode || 500;
    const rawMessage = err.message || 'Terjadi kesalahan pada server';
    const isProd = process.env.NODE_ENV === 'production';
    console.error(`[ERROR] ${statusCode}: ${rawMessage}`, err.stack);
    // Samarkan pesan error internal (5xx) di production agar tidak membocorkan detail SQL/path
    const clientMessage = isProd && statusCode >= 500 ? 'Terjadi kesalahan internal pada server' : rawMessage;
    res.status(statusCode).json({
        success: false,
        message: clientMessage,
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    });
};
exports.errorHandler = errorHandler;
const asyncHandler = (fn) => (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
};
exports.asyncHandler = asyncHandler;
//# sourceMappingURL=errorHandler.js.map