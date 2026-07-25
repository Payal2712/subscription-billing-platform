const { registerUser, loginUser } = require('../services/auth.service');
const { sendSuccess } = require('../utils/responseHandler');

/**
 * Handle POST /register
 */
const register = async (req, res, next) => {
  try {
    const { email, password, name } = req.body;
    const result = await registerUser({ email, password, name });
    return sendSuccess(res, 'User account registered successfully.', result, 201);
  } catch (error) {
    next(error);
  }
};

/**
 * Handle POST /login
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const result = await loginUser({ email, password });
    return sendSuccess(res, 'Login successful.', result, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Handle GET /me
 */
const getProfile = async (req, res, next) => {
  try {
    return sendSuccess(res, 'User profile fetched.', { user: req.user }, 200);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  getProfile
};
