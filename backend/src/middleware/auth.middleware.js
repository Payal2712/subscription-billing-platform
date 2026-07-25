const { verifyToken } = require('../config/jwt');
const prisma = require('../config/db');
const { sendError } = require('../utils/responseHandler');

/**
 * Protect routes by validating JWT Bearer token header
 */
const authenticateJWT = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return sendError(res, 'Access denied. No authentication token provided.', null, 401);
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyToken(token);

    // Verify user exists in database
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, email: true, name: true, stripeCustomerId: true }
    });

    if (!user) {
      return sendError(res, 'Invalid token. User account not found.', null, 401);
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return sendError(res, 'Session expired. Please log in again.', null, 401);
    }
    return sendError(res, 'Invalid or corrupted authentication token.', null, 401);
  }
};

module.exports = {
  authenticateJWT
};
