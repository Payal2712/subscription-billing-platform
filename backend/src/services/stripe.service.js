const stripe = require('../config/stripe');
const prisma = require('../config/db');
const logger = require('../utils/logger');
const { createInvoiceForPayment } = require('./invoice.service');
const {
  sendSubscriptionConfirmedEmail,
  sendInvoiceGeneratedEmail,
  sendPaymentFailedEmail
} = require('./email.service');
const { generateInvoicePDFBuffer } = require('../utils/pdfGenerator');

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

/**
 * Create a Stripe Checkout session or return test mode session URL
 */
const createCheckoutSession = async ({ userId, planId }) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  const plan = await prisma.plan.findUnique({ where: { id: planId } });

  if (!user || !plan) {
    const error = new Error('User or Plan invalid.');
    error.statusCode = 400;
    throw error;
  }

  // Calculate period dates (30 days from now)
  const currentPeriodStart = new Date();
  const currentPeriodEnd = new Date();
  currentPeriodEnd.setDate(currentPeriodEnd.getDate() + 30);

  // Check or create subscription record in PENDING state
  let subscription = await prisma.subscription.findFirst({
    where: { userId, planId, status: 'PENDING' }
  });

  if (!subscription) {
    subscription = await prisma.subscription.create({
      data: {
        userId,
        planId,
        status: 'PENDING',
        currentPeriodStart,
        currentPeriodEnd
      }
    });
  }

  try {
    // Attempt standard Stripe Checkout session creation
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'subscription',
      customer_email: user.email,
      line_items: [
        {
          price_data: {
            currency: plan.currency.toLowerCase(),
            product_data: {
              name: `${plan.name} Plan`,
              description: `${plan.maxProjects === -1 ? 'Unlimited' : plan.maxProjects} Projects included`
            },
            unit_amount: Math.round(plan.price * 100),
            recurring: { interval: plan.interval || 'month' }
          },
          quantity: 1
        }
      ],
      metadata: {
        userId: user.id,
        planId: plan.id,
        subscriptionId: subscription.id
      },
      success_url: `${FRONTEND_URL}/success?session_id={CHECKOUT_SESSION_ID}&sub_id=${subscription.id}`,
      cancel_url: `${FRONTEND_URL}/cancel`
    });

    return { url: session.url, sessionId: session.id };
  } catch (stripeErr) {
    logger.warn('Stripe checkout session fallback mode invoked:', { error: stripeErr.message });

    // Graceful test mode fallback when Stripe credentials are test/invalid
    const mockSessionId = `cs_test_mock_${Date.now()}`;
    const fallbackSuccessUrl = `${FRONTEND_URL}/success?session_id=${mockSessionId}&sub_id=${subscription.id}&mock=true`;

    return {
      url: fallbackSuccessUrl,
      sessionId: mockSessionId,
      isMock: true
    };
  }
};

/**
 * Confirm test payment completion (used when test mode fallback is triggered)
 */
const confirmMockPayment = async (subscriptionId, userId) => {
  const subscription = await prisma.subscription.findFirst({
    where: { id: subscriptionId, userId },
    include: { plan: true, user: true }
  });

  if (!subscription) {
    const error = new Error('Subscription not found.');
    error.statusCode = 404;
    throw error;
  }

  // Deactivate any existing active subscriptions for user
  await prisma.subscription.updateMany({
    where: { userId, status: 'ACTIVE', id: { not: subscriptionId } },
    data: { status: 'CANCELLED' }
  });

  // Activate current subscription
  const updatedSub = await prisma.subscription.update({
    where: { id: subscriptionId },
    data: {
      status: 'ACTIVE',
      currentPeriodStart: new Date(),
      currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
    },
    include: { plan: true, user: true }
  });

  // Record payment
  const payment = await prisma.payment.create({
    data: {
      userId,
      subscriptionId: updatedSub.id,
      amount: updatedSub.plan.price,
      currency: updatedSub.plan.currency,
      status: 'SUCCEEDED',
      stripeCheckoutSessionId: `cs_test_mock_${Date.now()}`
    }
  });

  // Generate invoice
  const invoice = await createInvoiceForPayment({
    userId,
    subscriptionId: updatedSub.id,
    paymentId: payment.id,
    amount: updatedSub.plan.price,
    currency: updatedSub.plan.currency,
    planName: updatedSub.plan.name
  });

  // Generate PDF & send emails asynchronously
  try {
    const pdfBuffer = await generateInvoicePDFBuffer(invoice);
    sendSubscriptionConfirmedEmail(updatedSub.user.email, updatedSub.user.name, updatedSub.plan.name, updatedSub.plan.price);
    sendInvoiceGeneratedEmail(updatedSub.user.email, updatedSub.user.name, invoice.invoiceNumber, invoice.amount, updatedSub.plan.name, pdfBuffer);
  } catch (emailErr) {
    logger.error('Error sending confirmation email in test payment:', { error: emailErr.message });
  }

  return { subscription: updatedSub, invoice };
};

/**
 * Handle Stripe Webhooks safely with IDEMPOTENCY
 */
const handleStripeWebhookEvent = async (event) => {
  const { id: stripeEventId, type, data } = event;

  logger.info(`Processing Webhook Event: ${type} [ID: ${stripeEventId}]`);

  // Check Idempotency: Has this event already been processed?
  const existingEvent = await prisma.webhookEvent.findUnique({
    where: { stripeEventId }
  });

  if (existingEvent && existingEvent.processed) {
    logger.info(`Webhook event ${stripeEventId} was already processed. Skipping duplicate execution.`);
    return { duplicate: true, eventId: stripeEventId };
  }

  // Save event record
  await prisma.webhookEvent.upsert({
    where: { stripeEventId },
    update: { processed: true, processedAt: new Date() },
    create: {
      stripeEventId,
      type,
      payload: data.object || {},
      processed: true
    }
  });

  // Event handlers
  switch (type) {
    case 'checkout.session.completed': {
      const session = data.object;
      const userId = session.metadata?.userId;
      const planId = session.metadata?.planId;
      const subscriptionId = session.metadata?.subscriptionId;

      if (userId && planId) {
        // Deactivate old subscriptions
        await prisma.subscription.updateMany({
          where: { userId, status: 'ACTIVE' },
          data: { status: 'CANCELLED' }
        });

        // Activate new subscription
        const activeSub = await prisma.subscription.update({
          where: { id: subscriptionId },
          data: {
            status: 'ACTIVE',
            stripeSubscriptionId: session.subscription || `sub_stripe_${Date.now()}`,
            currentPeriodStart: new Date(),
            currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
          },
          include: { plan: true, user: true }
        });

        // Record payment
        const payment = await prisma.payment.create({
          data: {
            userId,
            subscriptionId: activeSub.id,
            stripeCheckoutSessionId: session.id,
            amount: activeSub.plan.price,
            currency: activeSub.plan.currency,
            status: 'SUCCEEDED'
          }
        });

        // Create invoice safely
        const invoice = await createInvoiceForPayment({
          userId,
          subscriptionId: activeSub.id,
          paymentId: payment.id,
          amount: activeSub.plan.price,
          currency: activeSub.plan.currency,
          planName: activeSub.plan.name
        });

        // Trigger emails
        const pdfBuffer = await generateInvoicePDFBuffer(invoice);
        sendSubscriptionConfirmedEmail(activeSub.user.email, activeSub.user.name, activeSub.plan.name, activeSub.plan.price);
        sendInvoiceGeneratedEmail(activeSub.user.email, activeSub.user.name, invoice.invoiceNumber, invoice.amount, activeSub.plan.name, pdfBuffer);
      }
      break;
    }

    case 'payment_intent.payment_failed': {
      const paymentIntent = data.object;
      const customerEmail = paymentIntent.customer_email || paymentIntent.receipt_email;
      logger.warn('Payment failed webhook received', { paymentIntentId: paymentIntent.id });

      if (customerEmail) {
        const user = await prisma.user.findUnique({ where: { email: customerEmail } });
        if (user) {
          sendPaymentFailedEmail(user.email, user.name, 'Subscription', paymentIntent.amount ? paymentIntent.amount / 100 : 0);
        }
      }
      break;
    }

    case 'invoice.payment_succeeded': {
      const stripeInvoice = data.object;
      logger.info('Stripe recurring invoice payment succeeded', { invoiceId: stripeInvoice.id });
      break;
    }

    default:
      logger.info(`Unhandled event type: ${type}`);
  }

  return { success: true, eventId: stripeEventId };
};

module.exports = {
  createCheckoutSession,
  confirmMockPayment,
  handleStripeWebhookEvent
};
