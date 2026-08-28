import { createBaseEmailTemplate } from './BaseTemplate';
import { emailConfig } from '../config';

interface PaymentReceiptDetails {
    clientName: string;
    receiptNumber: string;
    paymentDate: string;
    paymentAmount: number;
    paymentMethod: string;
    invoiceNumber: string;
    matterTitle: string;
    transactionId?: string;
    remainingBalance: number;
    currency: string;
    paymentId: string;
}

export const createPaymentReceiptEmail = (receipt: PaymentReceiptDetails) => {
    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: receipt.currency || 'USD'
        }).format(amount);
    };

    const content = `
    <h1>✅ Payment Received - Thank You!</h1>
    
    <p>Dear ${receipt.clientName},</p>
    
    <p>This email confirms that we have received your payment. Thank you for your prompt payment.</p>
    
    <div class="info-box" style="background-color: #f0fdf4; border-left-color: #10b981;">
      <h2 style="margin-top: 0; color: #10b981;">Payment Receipt</h2>
      <div class="detail-row">
        <span class="detail-label">Receipt Number:</span>
        <span class="detail-value">${receipt.receiptNumber}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Payment Date:</span>
        <span class="detail-value">${receipt.paymentDate}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Invoice Number:</span>
        <span class="detail-value">${receipt.invoiceNumber}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Matter:</span>
        <span class="detail-value">${receipt.matterTitle}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Payment Method:</span>
        <span class="detail-value">${receipt.paymentMethod}</span>
      </div>
      ${receipt.transactionId ? `
      <div class="detail-row">
        <span class="detail-label">Transaction ID:</span>
        <span class="detail-value">${receipt.transactionId}</span>
      </div>
      ` : ''}
      <div class="detail-row" style="border-bottom: 2px solid #10b981; padding-top: 15px;">
        <span class="detail-label" style="font-size: 18px;">Payment Amount:</span>
        <span class="detail-value" style="font-size: 20px; font-weight: bold; color: #10b981;">
          ${formatCurrency(receipt.paymentAmount)}
        </span>
      </div>
    </div>
    
    ${receipt.remainingBalance > 0 ? `
    <div class="warning-box">
      <h3 style="margin-top: 0; color: #f59e0b;">Outstanding Balance</h3>
      <p style="margin: 0;">
        <strong>Remaining Balance:</strong> ${formatCurrency(receipt.remainingBalance)}
      </p>
      <p style="margin: 10px 0 0 0;">This payment has been applied to your account. You still have an outstanding balance.</p>
    </div>
    ` : `
    <div class="info-box" style="background-color: #f0fdf4; border-left-color: #10b981;">
      <p style="margin: 0; color: #10b981; font-weight: 600;">✓ Your account is paid in full. Thank you!</p>
    </div>
    `}
    
    <a href="${emailConfig.appUrl}/payments/${receipt.paymentId}/receipt" class="button">Download Receipt (PDF)</a>
    
    <h2>Payment Summary</h2>
    <table style="width: 100%; border-collapse: collapse; margin: 20px 0; background-color: #f9fafb; border-radius: 4px;">
      <tr>
        <td style="padding: 15px; font-weight: 600;">Invoice Amount:</td>
        <td style="padding: 15px; text-align: right;">${formatCurrency(receipt.paymentAmount + receipt.remainingBalance)}</td>
      </tr>
      <tr>
        <td style="padding: 15px; font-weight: 600; border-top: 1px solid #e5e7eb;">Payment Received:</td>
        <td style="padding: 15px; text-align: right; color: #10b981; border-top: 1px solid #e5e7eb;">
          -${formatCurrency(receipt.paymentAmount)}
        </td>
      </tr>
      <tr style="background-color: ${receipt.remainingBalance > 0 ? '#fef3c7' : '#f0fdf4'};">
        <td style="padding: 15px; font-weight: bold; font-size: 16px; border-top: 2px solid ${receipt.remainingBalance > 0 ? '#f59e0b' : '#10b981'};">
          Remaining Balance:
        </td>
        <td style="padding: 15px; text-align: right; font-weight: bold; font-size: 18px; border-top: 2px solid ${receipt.remainingBalance > 0 ? '#f59e0b' : '#10b981'}; color: ${receipt.remainingBalance > 0 ? '#f59e0b' : '#10b981'};">
          ${formatCurrency(receipt.remainingBalance)}
        </td>
      </tr>
    </table>
    
    <h2>Important Information</h2>
    <ul style="margin-left: 20px; color: #4b5563;">
      <li>Please keep this receipt for your records</li>
      <li>This receipt serves as proof of payment for tax purposes</li>
      <li>If you notice any discrepancies, please contact us within 7 days</li>
    </ul>
    
    <h2>Questions About This Payment?</h2>
    <p>If you have any questions about this payment or your account, please contact us:</p>
    <ul style="margin-left: 20px; color: #4b5563;">
      <li>Phone: ${emailConfig.firm.phone}</li>
      <li>Email: ${emailConfig.firm.email}</li>
    </ul>
    
    <p>We appreciate your business and look forward to continuing to serve your legal needs.</p>
    
    <p style="margin-top: 30px;">
      Best regards,<br>
      <strong>Billing Department</strong><br>
      ${emailConfig.firm.name}
    </p>
  `;

    return createBaseEmailTemplate(
        content,
        `Payment Receipt - ${formatCurrency(receipt.paymentAmount)} received`
    );
};

export const createRefundReceiptEmail = (refund: {
    clientName: string;
    refundAmount: number;
    refundDate: string;
    refundReason: string;
    originalPaymentDate: string;
    invoiceNumber: string;
    refundMethod: string;
    processingTime: string;
    currency: string;
}) => {
    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: refund.currency || 'USD'
        }).format(amount);
    };

    const content = `
    <h1>Refund Processed</h1>
    
    <p>Dear ${refund.clientName},</p>
    
    <p>This email confirms that a refund has been processed to your account.</p>
    
    <div class="info-box">
      <h2 style="margin-top: 0;">Refund Details</h2>
      <div class="detail-row">
        <span class="detail-label">Refund Amount:</span>
        <span class="detail-value" style="font-size: 18px; font-weight: 600; color: #10b981;">
          ${formatCurrency(refund.refundAmount)}
        </span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Refund Date:</span>
        <span class="detail-value">${refund.refundDate}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Original Payment Date:</span>
        <span class="detail-value">${refund.originalPaymentDate}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Invoice Number:</span>
        <span class="detail-value">${refund.invoiceNumber}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Refund Method:</span>
        <span class="detail-value">${refund.refundMethod}</span>
      </div>
    </div>
    
    <h2>Reason for Refund</h2>
    <p>${refund.refundReason}</p>
    
    <div class="warning-box">
      <h3 style="margin-top: 0; color: #f59e0b;">⏰ Processing Time</h3>
      <p style="margin: 0;">Please allow <strong>${refund.processingTime}</strong> for the refund to appear in your account, depending on your financial institution.</p>
    </div>
    
    <h2>Questions About This Refund?</h2>
    <p>If you have any questions or if you don't see the refund in your account after the processing period, please contact us:</p>
    <ul style="margin-left: 20px; color: #4b5563;">
      <li>Phone: ${emailConfig.firm.phone}</li>
      <li>Email: ${emailConfig.firm.email}</li>
    </ul>
    
    <p style="margin-top: 30px;">
      Best regards,<br>
      <strong>Billing Department</strong><br>
      ${emailConfig.firm.name}
    </p>
  `;

    return createBaseEmailTemplate(content, `Refund Processed - ${formatCurrency(refund.refundAmount)}`);
};
