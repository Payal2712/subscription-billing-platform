const express = require('express');
const { handleWebhook } = require('../controllers/webhook.controller');

const router = express.Router();

// Parse raw body for Stripe signature validation
router.post('/', express.raw({ type: 'application/json' }), handleWebhook);

module.exports = router;
