const { apiResponse } = require('../utils/helpers');

const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const errors = result.error.flatten().fieldErrors;
    return apiResponse(res, {
      status: 422,
      success: false,
      message: 'Validation failed',
      errors,
    });
  }
  req.body = result.data;
  next();
};

module.exports = validate;
