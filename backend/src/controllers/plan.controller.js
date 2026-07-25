const prisma = require('../config/db');
const { sendSuccess } = require('../utils/responseHandler');

/**
 * Handle GET /plans - Retrieve subscription plans list
 */
const getPlans = async (req, res, next) => {
  try {
    const plans = await prisma.plan.findMany({
      orderBy: { price: 'asc' }
    });

    return sendSuccess(res, 'Subscription plans retrieved.', { plans });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPlans
};
