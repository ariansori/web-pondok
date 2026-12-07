import { Request, Response, NextFunction } from 'express';

export interface ApiError extends Error {
  statusCode?: number;
  details?: unknown;
}

export const errorHandler = (
  err: ApiError,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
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

export const asyncHandler = (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
