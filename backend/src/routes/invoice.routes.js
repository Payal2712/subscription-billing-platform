const express = require('express');
const { getInvoices, downloadInvoicePDF } = require('../controllers/invoice.controller');
const { authenticateJWT } = require('../middleware/auth.middleware');

const router = express.Router();

router.use(authenticateJWT);

router.get('/', getInvoices);
router.get('/:id/pdf', downloadInvoicePDF);

module.exports = router;
