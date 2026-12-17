const { config } = require('../config/env');

function notFoundHandler(req, res) {
  return res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: 'Bad Request',
      message: 'Malformed JSON request payload',
    });
  }

  const statusCode = err.statusCode || err.status || 500;
  const errorLabel =
    statusCode === 404
      ? err.message || 'Not Found'
      : statusCode === 401
        ? 'Unauthorized'
        : statusCode === 413
          ? 'Payload Too Large'
          : statusCode === 400
            ? 'Bad Request'
            : statusCode < 500
              ? err.message || 'Bad Request'
              : 'Internal Server Error';

  const message =
    statusCode >= 500 && config.isProduction
      ? 'An unexpected server error occurred'
      : err.message || 'An unexpected error occurred';

  if (statusCode >= 500 && !config.isTest) {
    console.error('[Error]', err);
  }

  return res.status(statusCode).json({
    error: errorLabel,
    message,
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
