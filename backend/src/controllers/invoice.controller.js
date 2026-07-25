const { getUserInvoices, getInvoicePDF } = require('../services/invoice.service');
const { sendSuccess } = require('../utils/responseHandler');

/**
 * Handle GET /invoices - List user invoices
 */
const getInvoices = async (req, res, next) => {
  try {
    const invoices = await getUserInvoices(req.user.id);
    return sendSuccess(res, 'Invoices fetched successfully.', { invoices });
  } catch (error) {
    next(error);
  }
};

/**
 * Handle GET /invoices/:id/pdf - Stream PDF download for invoice
 */
const downloadInvoicePDF = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { invoice, pdfBuffer } = await getInvoicePDF(id, req.user.id);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="Invoice_${invoice.invoiceNumber}.pdf"`);
    res.setHeader('Content-Length', pdfBuffer.length);

    return res.send(pdfBuffer);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getInvoices,
  downloadInvoicePDF
};
