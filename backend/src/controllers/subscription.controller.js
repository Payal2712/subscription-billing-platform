const {
  getUserSubscription,
  upgradeSubscription,
  downgradeSubscription,
  cancelSubscription
} = require('../services/subscription.service');
const { sendSuccess } = require('../utils/responseHandler');

/**
 * Handle GET /subscription - Fetch user's active subscription status
 */
const getSubscription = async (req, res, next) => {
  try {
    const subscription = await getUserSubscription(req.user.id);
    return sendSuccess(res, 'Subscription details retrieved.', { subscription });
  } catch (error) {
    next(error);
  }
};

/**
 * Handle POST /upgrade - Upgrade active subscription
 */
const upgrade = async (req, res, next) => {
  try {
    const { planId } = req.body;
    const subscription = await upgradeSubscription(req.user.id, planId);
    return sendSuccess(res, 'Subscription successfully upgraded.', { subscription });
  } catch (error) {
    next(error);
  }
};

/**
 * Handle POST /downgrade - Downgrade active subscription
 */
const downgrade = async (req, res, next) => {
  try {
    const { planId } = req.body;
    const subscription = await downgradeSubscription(req.user.id, planId);
    return sendSuccess(res, 'Subscription successfully downgraded.', { subscription });
  } catch (error) {
    next(error);
  }
};

/**
 * Handle POST /cancel - Cancel subscription at end of billing cycle
 */
const cancel = async (req, res, next) => {
  try {
    const subscription = await cancelSubscription(req.user.id);
    return sendSuccess(res, 'Subscription scheduled for cancellation.', { subscription });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSubscription,
  upgrade,
  downgrade,
  cancel
};
