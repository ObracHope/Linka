const logger = require('../utils/logger');

module.exports = (err, _req, res, _next) => {
  logger.error(err.message, err.stack);

  const status = err.status || 500;
  res.status(status).json({
    success: false,
    message: err.message || 'Internal server error',
    errors: err.errors || null,
  });
};
