const express = require('express');
const { body } = require('express-validator');
const { createCheckout, confirmTestCheckout } = require('../controllers/checkout.controller');
const { authenticateJWT } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');

const router = express.Router();

router.post(
  '/',
  authenticateJWT,
  [body('planId').notEmpty().withMessage('planId is required.')],
  validate,
  createCheckout
);

router.post(
  '/confirm-test',
  authenticateJWT,
  [body('subscriptionId').notEmpty().withMessage('subscriptionId is required.')],
  validate,
  confirmTestCheckout
);

module.exports = router;
