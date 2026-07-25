const logger = require('../utils/logger');
const { sendError } = require('../utils/responseHandler');

/**
 * Global error handler middleware
 */
const errorHandler = (err, req, res, next) => {
  logger.error('Unhandled Application Error:', {
    message: err.message,
    stack: err.stack,
    path: req.originalUrl,
    method: req.method
  });

  // Prisma database unique constraint error handling
  if (err.code === 'P2002') {
    const fields = err.meta?.target ? err.meta.target.join(', ') : 'field';
    return sendError(res, `A record with this ${fields} already exists.`, null, 409);
  }

  const statusCode = err.statusCode || 500;
  const message = process.env.NODE_ENV === 'production' && statusCode === 500
    ? 'An unexpected server error occurred.'
    : err.message || 'Internal Server Error';

  return sendError(res, message, null, statusCode);
};

module.exports = errorHandler;
