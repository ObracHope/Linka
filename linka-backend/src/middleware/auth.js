const jwt = require('jsonwebtoken');
const { apiResponse } = require('../utils/helpers');

const auth = (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    if (!token) {
      return apiResponse(res, { status: 401, success: false, message: 'Please authenticate' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.id;
    req.userRole = decoded.role;
    next();
  } catch {
    return apiResponse(res, { status: 401, success: false, message: 'Invalid or expired token' });
  }
};

const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.userRole)) {
    return apiResponse(res, { status: 403, success: false, message: 'Access denied' });
  }
  next();
};

module.exports = { auth, requireRole };
