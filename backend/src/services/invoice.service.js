const prisma = require('../config/db');
const { generateInvoicePDFBuffer } = require('../utils/pdfGenerator');
const logger = require('../utils/logger');

/**
 * Generate unique Invoice Number format INV-YYYYMMDD-XXXX
 */
const generateInvoiceNumber = () => {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  return `INV-${dateStr}-${randomSuffix}`;
};

/**
 * Create invoice record in database safely (avoids duplicate creation for payments)
 */
const createInvoiceForPayment = async ({ userId, subscriptionId, paymentId, amount, currency, planName }) => {
  // Check if invoice already exists for this paymentId
  if (paymentId) {
    const existingInvoice = await prisma.invoice.findUnique({
      where: { paymentId }
    });
    if (existingInvoice) {
      logger.info(`Invoice already exists for paymentId ${paymentId}`, { invoiceId: existingInvoice.id });
      return existingInvoice;
    }
  }

  const invoiceNumber = generateInvoiceNumber();

  const invoice = await prisma.invoice.create({
    data: {
      invoiceNumber,
      userId,
      subscriptionId,
      paymentId,
      amount,
      currency: currency || 'USD',
      status: 'PAID',
      planName
    },
    include: {
      user: true,
      subscription: true
    }
  });

  logger.info(`Generated invoice ${invoice.invoiceNumber} for user ${userId}`, { amount, planName });
  return invoice;
};

/**
 * Fetch list of invoices for a user
 */
const getUserInvoices = async (userId) => {
  return await prisma.invoice.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' }
  });
};

/**
 * Get single invoice with PDF buffer for download
 */
const getInvoicePDF = async (invoiceId, userId) => {
  const invoice = await prisma.invoice.findFirst({
    where: { id: invoiceId, userId },
    include: { user: true }
  });

  if (!invoice) {
    const error = new Error('Invoice not found or access denied.');
    error.statusCode = 404;
    throw error;
  }

  const pdfBuffer = await generateInvoicePDFBuffer(invoice);
  return { invoice, pdfBuffer };
};

module.exports = {
  createInvoiceForPayment,
  getUserInvoices,
  getInvoicePDF,
  generateInvoiceNumber
};
