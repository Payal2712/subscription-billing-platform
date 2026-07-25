const stripe = require('../config/stripe');
const { handleStripeWebhookEvent } = require('../services/stripe.service');
const logger = require('../utils/logger');

/**
 * Handle POST /webhook - Stripe Webhook Endpoint (Idempotent)
 */
const handleWebhook = async (req, res, next) => {
  const sig = req.headers['stripe-signature'];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  let event;

  try {
    if (sig && webhookSecret && webhookSecret !== 'whsec_MockStripeWebhookSecretForDevTesting123456789') {
      // Validate real signature when configured
      event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
    } else {
      // Fallback parse body directly for testing / development
      event = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    }

    const result = await handleStripeWebhookEvent(event);
    return res.status(200).json({ received: true, ...result });
  } catch (err) {
    logger.error('Webhook signature verification or processing failed:', { error: err.message });
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }
};

module.exports = {
  handleWebhook
};
