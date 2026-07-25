const PDFDocument = require('pdfkit');

/**
 * Generate a PDF invoice document for a subscription payment
 * @param {Object} invoice - Invoice database object with relations (user, plan, etc.)
 * @returns {Promise<Buffer>} PDF file buffer
 */
const generateInvoicePDFBuffer = (invoice) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50 });
      const buffers = [];

      doc.on('data', (chunk) => buffers.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(buffers)));
      doc.on('error', (err) => reject(err));

      // Brand Header
      doc.fillColor('#4F46E5')
         .fontSize(24)
         .font('Helvetica-Bold')
         .text('SaaSify Billing', 50, 45);

      doc.fillColor('#6B7280')
         .fontSize(10)
         .font('Helvetica')
         .text('Official Subscription Receipt', 50, 75);

      // Invoice Details Block
      doc.fillColor('#111827')
         .fontSize(16)
         .font('Helvetica-Bold')
         .text(`INVOICE: ${invoice.invoiceNumber}`, 320, 45, { align: 'right' });

      doc.fillColor('#6B7280')
         .fontSize(10)
         .font('Helvetica')
         .text(`Date: ${new Date(invoice.issuedAt || invoice.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`, 320, 68, { align: 'right' })
         .text(`Status: ${invoice.status}`, 320, 83, { align: 'right' });

      doc.moveTo(50, 110).lineTo(550, 110).strokeColor('#E5E7EB').stroke();

      // Customer & Billed To Section
      doc.fillColor('#374151').fontSize(11).font('Helvetica-Bold').text('Billed To:', 50, 130);
      doc.fillColor('#1F2937').fontSize(10).font('Helvetica').text(invoice.user?.name || 'Valued Customer', 50, 148);
      doc.fillColor('#6B7280').text(invoice.user?.email || '', 50, 163);

      // Line Items Table Header
      const tableTop = 210;
      doc.fillColor('#111827').fontSize(10).font('Helvetica-Bold');
      doc.text('Item / Description', 50, tableTop);
      doc.text('Billing Cycle', 300, tableTop);
      doc.text('Amount', 480, tableTop, { align: 'right' });

      doc.moveTo(50, tableTop + 15).lineTo(550, tableTop + 15).strokeColor('#4F46E5').lineWidth(1.5).stroke();

      // Line Item Row
      const rowTop = tableTop + 25;
      doc.fillColor('#1F2937').fontSize(10).font('Helvetica');
      doc.text(`${invoice.planName} Plan Subscription`, 50, rowTop);
      doc.text('Monthly', 300, rowTop);
      doc.text(`$${invoice.amount.toFixed(2)} ${invoice.currency.toUpperCase()}`, 480, rowTop, { align: 'right' });

      doc.moveTo(50, rowTop + 20).lineTo(550, rowTop + 20).strokeColor('#F3F4F6').lineWidth(1).stroke();

      // Totals Section
      const totalTop = rowTop + 40;
      doc.fillColor('#6B7280').fontSize(10).font('Helvetica').text('Subtotal:', 380, totalTop);
      doc.fillColor('#1F2937').text(`$${invoice.amount.toFixed(2)}`, 480, totalTop, { align: 'right' });

      doc.fillColor('#6B7280').text('Tax (0%):', 380, totalTop + 18);
      doc.fillColor('#1F2937').text('$0.00', 480, totalTop + 18, { align: 'right' });

      doc.moveTo(380, totalTop + 35).lineTo(550, totalTop + 35).strokeColor('#E5E7EB').stroke();

      doc.fillColor('#111827').fontSize(12).font('Helvetica-Bold').text('Total Paid:', 380, totalTop + 45);
      doc.fillColor('#4F46E5').fontSize(14).font('Helvetica-Bold').text(`$${invoice.amount.toFixed(2)} ${invoice.currency.toUpperCase()}`, 480, totalTop + 43, { align: 'right' });

      // Footer Note
      doc.fillColor('#9CA3AF')
         .fontSize(9)
         .font('Helvetica')
         .text('Thank you for your business! If you have any questions regarding this invoice, please contact support.', 50, 700, { align: 'center', width: 500 });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};

module.exports = {
  generateInvoicePDFBuffer
};
