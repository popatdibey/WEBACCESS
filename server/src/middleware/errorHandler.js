import { logger } from '../utils/logger.js';

export function errorHandler(err, req, res, _next) {
  const status = err.statusCode || err.status || 500;
  logger.error(`${req.method} ${req.originalUrl} -> ${status}: ${err.message}`);
  res.status(status).json({
    error: status >= 500 ? 'Internal server error' : err.message,
    code: err.code || 'INTERNAL_ERROR',
  });
}
