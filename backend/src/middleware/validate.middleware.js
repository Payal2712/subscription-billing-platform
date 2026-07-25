const { validationResult } = require('express-validator');
const { sendError } = require('../utils/responseHandler');

/**
 * Express middleware to validate express-validator rules
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return sendError(
      res,
      'Validation failed. Please check input parameters.',
      errors.array().map(err => ({ field: err.path, message: err.msg })),
      422
    );
  }
  next();
};

module.exports = {
  validate
};
