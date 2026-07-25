const transporter = require('../config/mailer');
const logger = require('../utils/logger');

const FROM_ADDRESS = process.env.EMAIL_FROM || '"Subscription Billing" <no-reply@billingplatform.com>';

/**
 * Send Subscription Confirmation email
 */
const sendSubscriptionConfirmedEmail = async (userEmail, userName, planName, amount) => {
  try {
    const html = `
      <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
        <h2 style="color: #4F46E5;">Welcome to Your New Plan!</h2>
        <p>Hi <strong>${userName}</strong>,</p>
        <p>Your subscription to the <strong>${planName} Plan</strong> ($${amount}/month) has been successfully activated.</p>
        <p>You can now access all features included in your plan from your dashboard.</p>
        <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
        <p style="font-size: 12px; color: #777;">Thank you for choosing SaaSify Billing.</p>
      </div>
    `;

    const info = await transporter.sendMail({
      from: FROM_ADDRESS,
      to: userEmail,
      subject: `Subscription Confirmed: ${planName} Plan`,
      html
    });

    logger.info(`Subscription confirmation email sent to ${userEmail}`, { messageId: info.messageId });
  } catch (error) {
    logger.error('Failed to send subscription confirmation email:', { error: error.message });
  }
};

/**
 * Send Invoice Generated email with PDF attachment
 */
const sendInvoiceGeneratedEmail = async (userEmail, userName, invoiceNumber, amount, planName, pdfBuffer) => {
  try {
    const html = `
      <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
        <h2 style="color: #4F46E5;">Invoice Generated - ${invoiceNumber}</h2>
        <p>Hi <strong>${userName}</strong>,</p>
        <p>Thank you for your payment of <strong>$${amount.toFixed(2)}</strong> for the <strong>${planName} Plan</strong>.</p>
        <p>Please find your official PDF receipt attached to this email.</p>
        <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
        <p style="font-size: 12px; color: #777;">SaaSify Billing Platform</p>
      </div>
    `;

    const attachments = pdfBuffer ? [{
      filename: `Invoice_${invoiceNumber}.pdf`,
      content: pdfBuffer,
      contentType: 'application/pdf'
    }] : [];

    const info = await transporter.sendMail({
      from: FROM_ADDRESS,
      to: userEmail,
      subject: `New Invoice #${invoiceNumber}`,
      html,
      attachments
    });

    logger.info(`Invoice email sent to ${userEmail}`, { messageId: info.messageId });
  } catch (error) {
    logger.error('Failed to send invoice email:', { error: error.message });
  }
};

/**
 * Send Payment Failed email notification
 */
const sendPaymentFailedEmail = async (userEmail, userName, planName, amount) => {
  try {
    const html = `
      <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
        <h2 style="color: #DC2626;">Payment Action Required</h2>
        <p>Hi <strong>${userName}</strong>,</p>
        <p>We were unable to process your payment of <strong>$${amount}</strong> for your <strong>${planName} Plan</strong> subscription.</p>
        <p>Please log in to your account dashboard and update your payment details or retry payment to prevent service disruption.</p>
        <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
        <p style="font-size: 12px; color: #777;">SaaSify Billing Support</p>
      </div>
    `;

    const info = await transporter.sendMail({
      from: FROM_ADDRESS,
      to: userEmail,
      subject: `Payment Failed - Action Required`,
      html
    });

    logger.info(`Payment failure email sent to ${userEmail}`, { messageId: info.messageId });
  } catch (error) {
    logger.error('Failed to send payment failed email:', { error: error.message });
  }
};

/**
 * Send Subscription Cancelled email notification
 */
const sendSubscriptionCancelledEmail = async (userEmail, userName, planName, periodEndDate) => {
  try {
    const formattedDate = new Date(periodEndDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    const html = `
      <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
        <h2 style="color: #4F46E5;">Subscription Cancellation Request</h2>
        <p>Hi <strong>${userName}</strong>,</p>
        <p>Your subscription to the <strong>${planName} Plan</strong> has been scheduled for cancellation.</p>
        <p>You will continue to have full access until the end of your current billing period on <strong>${formattedDate}</strong>.</p>
        <p>You can reactivate or switch plans anytime before then.</p>
        <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
        <p style="font-size: 12px; color: #777;">We hope to see you back soon!</p>
      </div>
    `;

    const info = await transporter.sendMail({
      from: FROM_ADDRESS,
      to: userEmail,
      subject: `Subscription Cancelled: ${planName}`,
      html
    });

    logger.info(`Subscription cancelled email sent to ${userEmail}`, { messageId: info.messageId });
  } catch (error) {
    logger.error('Failed to send subscription cancelled email:', { error: error.message });
  }
};

module.exports = {
  sendSubscriptionConfirmedEmail,
  sendInvoiceGeneratedEmail,
  sendPaymentFailedEmail,
  sendSubscriptionCancelledEmail
};
