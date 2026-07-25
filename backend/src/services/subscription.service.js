const prisma = require('../config/db');
const { sendSubscriptionCancelledEmail, sendSubscriptionConfirmedEmail } = require('./email.service');
const logger = require('../utils/logger');

/**
 * Get active user subscription with plan details
 */
const getUserSubscription = async (userId) => {
  const subscription = await prisma.subscription.findFirst({
    where: { userId, status: { in: ['ACTIVE', 'PENDING'] } },
    include: { plan: true },
    orderBy: { createdAt: 'desc' }
  });

  if (!subscription) {
    return {
      status: 'EXPIRED',
      plan: null,
      currentPeriodEnd: null
    };
  }

  // Check if subscription has naturally expired
  if (new Date() > new Date(subscription.currentPeriodEnd) && subscription.status === 'ACTIVE') {
    const expiredSub = await prisma.subscription.update({
      where: { id: subscription.id },
      data: { status: 'EXPIRED' },
      include: { plan: true }
    });
    return expiredSub;
  }

  return subscription;
};

/**
 * Upgrade subscription to a higher plan
 */
const upgradeSubscription = async (userId, targetPlanId) => {
  const targetPlan = await prisma.plan.findUnique({ where: { id: targetPlanId } });
  if (!targetPlan) {
    const error = new Error('Target plan not found.');
    error.statusCode = 404;
    throw error;
  }

  const currentSub = await prisma.subscription.findFirst({
    where: { userId, status: 'ACTIVE' },
    include: { plan: true, user: true }
  });

  if (!currentSub) {
    const error = new Error('No active subscription found to upgrade. Please select a plan.');
    error.statusCode = 400;
    throw error;
  }

  if (targetPlan.price <= currentSub.plan.price) {
    const error = new Error('Upgrade target plan must have a higher price than current plan.');
    error.statusCode = 400;
    throw error;
  }

  // Update subscription to new plan
  const upgradedSub = await prisma.subscription.update({
    where: { id: currentSub.id },
    data: {
      planId: targetPlan.id,
      status: 'ACTIVE',
      cancelAtPeriodEnd: false,
      updatedAt: new Date()
    },
    include: { plan: true, user: true }
  });

  logger.info(`User ${userId} upgraded subscription to ${targetPlan.name}`);
  sendSubscriptionConfirmedEmail(upgradedSub.user.email, upgradedSub.user.name, targetPlan.name, targetPlan.price);

  return upgradedSub;
};

/**
 * Downgrade subscription to a lower plan
 */
const downgradeSubscription = async (userId, targetPlanId) => {
  const targetPlan = await prisma.plan.findUnique({ where: { id: targetPlanId } });
  if (!targetPlan) {
    const error = new Error('Target plan not found.');
    error.statusCode = 404;
    throw error;
  }

  const currentSub = await prisma.subscription.findFirst({
    where: { userId, status: 'ACTIVE' },
    include: { plan: true, user: true }
  });

  if (!currentSub) {
    const error = new Error('No active subscription found to downgrade.');
    error.statusCode = 400;
    throw error;
  }

  if (targetPlan.price >= currentSub.plan.price) {
    const error = new Error('Downgrade target plan must have a lower price than current plan.');
    error.statusCode = 400;
    throw error;
  }

  const downgradedSub = await prisma.subscription.update({
    where: { id: currentSub.id },
    data: {
      planId: targetPlan.id,
      status: 'ACTIVE',
      updatedAt: new Date()
    },
    include: { plan: true, user: true }
  });

  logger.info(`User ${userId} downgraded subscription to ${targetPlan.name}`);
  sendSubscriptionConfirmedEmail(downgradedSub.user.email, downgradedSub.user.name, targetPlan.name, targetPlan.price);

  return downgradedSub;
};

/**
 * Cancel active subscription at period end
 */
const cancelSubscription = async (userId) => {
  const currentSub = await prisma.subscription.findFirst({
    where: { userId, status: 'ACTIVE' },
    include: { plan: true, user: true }
  });

  if (!currentSub) {
    const error = new Error('No active subscription to cancel.');
    error.statusCode = 400;
    throw error;
  }

  const cancelledSub = await prisma.subscription.update({
    where: { id: currentSub.id },
    data: {
      status: 'CANCELLED',
      cancelAtPeriodEnd: true,
      updatedAt: new Date()
    },
    include: { plan: true, user: true }
  });

  logger.info(`User ${userId} cancelled subscription ${cancelledSub.id}`);
  sendSubscriptionCancelledEmail(cancelledSub.user.email, cancelledSub.user.name, cancelledSub.plan.name, cancelledSub.currentPeriodEnd);

  return cancelledSub;
};

module.exports = {
  getUserSubscription,
  upgradeSubscription,
  downgradeSubscription,
  cancelSubscription
};
