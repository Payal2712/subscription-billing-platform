const { createCheckoutSession, confirmMockPayment } = require('../services/stripe.service');
const { sendSuccess } = require('../utils/responseHandler');

/**
 * Handle POST /checkout - Initiate Stripe Checkout session
 */
const createCheckout = async (req, res, next) => {
  try {
    const { planId } = req.body;
    const userId = req.user.id;

    const result = await createCheckoutSession({ userId, planId });
    return sendSuccess(res, 'Checkout session created successfully.', result, 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Handle POST /checkout/confirm-test - Confirm test/mock payment when Stripe CLI is not running
 */
const confirmTestCheckout = async (req, res, next) => {
  try {
    const { subscriptionId } = req.body;
    const userId = req.user.id;

    const result = await confirmMockPayment(subscriptionId, userId);
    return sendSuccess(res, 'Test payment confirmed and subscription activated.', result, 200);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createCheckout,
  confirmTestCheckout
};
