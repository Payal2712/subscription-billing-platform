const express = require('express');
const { body } = require('express-validator');
const {
  getSubscription,
  upgrade,
  downgrade,
  cancel
} = require('../controllers/subscription.controller');
const { authenticateJWT } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');

const router = express.Router();

router.use(authenticateJWT);

router.get('/', getSubscription);
router.post('/upgrade', [body('planId').notEmpty().withMessage('planId is required.')], validate, upgrade);
router.post('/downgrade', [body('planId').notEmpty().withMessage('planId is required.')], validate, downgrade);
router.post('/cancel', cancel);

module.exports = router;
