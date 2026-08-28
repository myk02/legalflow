import { createBaseEmailTemplate } from './BaseTemplate';
import { emailConfig } from '../config';

interface PaymentMethodDetails {
    type: string;
    displayName: string;
    details: Array<{
        label: string;
        value: string;
    }>;
}

interface InvoiceDetails {
    clientName: string;
    invoiceNumber: string;
    invoiceDate: string;
    dueDate: string;
    matterTitle: string;
    lineItems: Array<{
        description: string;
        quantity: number;
        rate: number;
        amount: number;
    }>;
    subtotal: number;
    tax: number;
    total: number;
    amountDue: number;
    paymentInstructions: string;
    paymentMethods?: PaymentMethodDetails[];
    invoiceId: string;
    currency: string;
    daysOverdue: number;
}

export const createInvoiceEmail = (invoice: InvoiceDetails) => {
    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: invoice.currency || 'USD'
        }).format(amount);
    };

    const content = `
    <h1>Invoice from ${emailConfig.firm.name}</h1>
    
    <p>Dear ${invoice.clientName},</p>
    
    <p>Thank you for choosing ${emailConfig.firm.name} for your legal needs. Please find your invoice details below.</p>
    
    <div class="info-box">
      <h2 style="margin-top: 0;">Invoice Summary</h2>
      <div class="detail-row">
        <span class="detail-label">Invoice Number:</span>
        <span class="detail-value">${invoice.invoiceNumber}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Invoice Date:</span>
        <span class="detail-value">${invoice.invoiceDate}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Due Date:</span>
        <span class="detail-value">${invoice.dueDate}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Matter:</span>
        <span class="detail-value">${invoice.matterTitle}</span>
      </div>
      <div class="detail-row" style="border-bottom: 2px solid #3b82f6; padding-top: 15px;">
        <span class="detail-label" style="font-size: 18px;">Amount Due:</span>
        <span class="detail-value" style="font-size: 20px; font-weight: bold; color: #1e3a8a;">
          ${formatCurrency(invoice.amountDue)}
        </span>
      </div>
    </div>
    
    <h2>Invoice Details</h2>
    <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
      <thead>
        <tr style="background-color: #f3f4f6;">
          <th style="padding: 12px; text-align: left; border-bottom: 2px solid #e5e7eb;">Description</th>
          <th style="padding: 12px; text-align: center; border-bottom: 2px solid #e5e7eb;">Qty</th>
          <th style="padding: 12px; text-align: right; border-bottom: 2px solid #e5e7eb;">Rate</th>
          <th style="padding: 12px; text-align: right; border-bottom: 2px solid #e5e7eb;">Amount</th>
        </tr>
      </thead>
      <tbody>
        ${invoice.lineItems.map(item => `
          <tr>
            <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">${item.description}</td>
            <td style="padding: 12px; text-align: center; border-bottom: 1px solid #e5e7eb;">${item.quantity}</td>
            <td style="padding: 12px; text-align: right; border-bottom: 1px solid #e5e7eb;">${formatCurrency(item.rate)}</td>
            <td style="padding: 12px; text-align: right; border-bottom: 1px solid #e5e7eb;">${formatCurrency(item.amount)}</td>
          </tr>
        `).join('')}
        <tr>
          <td colspan="3" style="padding: 12px; text-align: right; font-weight: 600;">Subtotal:</td>
          <td style="padding: 12px; text-align: right;">${formatCurrency(invoice.subtotal)}</td>
        </tr>
        ${invoice.tax > 0 ? `
        <tr>
          <td colspan="3" style="padding: 12px; text-align: right; font-weight: 600;">Tax:</td>
          <td style="padding: 12px; text-align: right;">${formatCurrency(invoice.tax)}</td>
        </tr>
        ` : ''}
        <tr style="background-color: #eff6ff;">
          <td colspan="3" style="padding: 15px; text-align: right; font-weight: bold; font-size: 16px; border-top: 2px solid #3b82f6;">
            Total Amount Due:
          </td>
          <td style="padding: 15px; text-align: right; font-weight: bold; font-size: 18px; color: #1e3a8a; border-top: 2px solid #3b82f6;">
            ${formatCurrency(invoice.total)}
          </td>
        </tr>
      </tbody>
    </table>
    
    <a href="${emailConfig.appUrl}/invoices/${invoice.invoiceId}" class="button">View & Pay Invoice Online</a>
    
    <h2>Payment Instructions</h2>
    ${invoice.paymentMethods && invoice.paymentMethods.length > 0 ? `
    <div style="background-color: #f9fafb; padding: 20px; border-radius: 8px; margin: 20px 0;">
      ${invoice.paymentMethods.map(method => `
        <p style="margin: 0 0 10px 0;"><strong>${method.displayName}</strong></p>
        ${method.details.map(detail => detail.label && detail.value ? `<p style="margin: 0 0 4px 0;"><span style="font-weight: 600;">${detail.label}:</span> ${detail.value}</p>` : "").join("")}
        <hr style="margin: 15px 0; border: none; border-top: 1px solid #e5e7eb;" />
      `).join("")}
    </div>
    ` : `
    <div style="background-color: #f9fafb; padding: 20px; border-radius: 4px; margin: 20px 0;">
      <p style="margin: 0; white-space: pre-line;">${invoice.paymentInstructions}</p>
    </div>
    `}
    
    <div class="warning-box">
      <p style="margin: 0;"><strong>Payment Due:</strong> ${invoice.dueDate}</p>
      <p style="margin: 10px 0 0 0;">Please ensure payment is received by the due date to avoid late fees.</p>
    </div>
    
    <h2>Questions About This Invoice?</h2>
    <p>If you have any questions or concerns about this invoice, please contact our billing department:</p>
    <ul style="margin-left: 20px; color: #4b5563;">
      <li>Phone: ${emailConfig.firm.phone}</li>
      <li>Email: ${emailConfig.firm.email}</li>
    </ul>
    
    <p>Thank you for your business. We appreciate the opportunity to serve you.</p>
    
    <p style="margin-top: 30px;">
      Best regards,<br>
      <strong>Billing Department</strong><br>
      ${emailConfig.firm.name}
    </p>
  `;

    return createBaseEmailTemplate(content, `Invoice ${invoice.invoiceNumber} - ${formatCurrency(invoice.total)} Due ${invoice.dueDate}`);
};

export const createInvoiceReminderEmail = (invoice: {
    clientName: string;
    invoiceNumber: string;
    dueDate: string;
    amountDue: number;
    daysOverdue: number;
    invoiceId: string;
    currency: string;
}) => {
    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: invoice.currency || 'USD'
        }).format(amount);
    };

    const isOverdue = invoice.daysOverdue > 0;

    const content = `
    <h1>${isOverdue ? '⚠️ Overdue' : '⏰ Upcoming'} Invoice Reminder</h1>
    
    <p>Dear ${invoice.clientName},</p>
    
    <p>${isOverdue
            ? `This is a reminder that invoice ${invoice.invoiceNumber} is now <strong>${invoice.daysOverdue} day${invoice.daysOverdue > 1 ? 's' : ''} overdue</strong>.`
            : `This is a friendly reminder that invoice ${invoice.invoiceNumber} is due soon.`
        }</p>
    
    <div class="${isOverdue ? 'warning-box' : 'info-box'}">
      <h2 style="margin-top: 0;">Invoice Summary</h2>
      <div class="detail-row" style="border-color: ${isOverdue ? '#fde68a' : '#dbeafe'};">
        <span class="detail-label">Invoice Number:</span>
        <span class="detail-value">${invoice.invoiceNumber}</span>
      </div>
      <div class="detail-row" style="border-color: ${isOverdue ? '#fde68a' : '#dbeafe'};">
        <span class="detail-label">${isOverdue ? 'Was Due:' : 'Due Date:'}</span>
        <span class="detail-value" style="color: ${isOverdue ? '#dc2626' : 'inherit'}; font-weight: ${isOverdue ? '600' : 'normal'};">
          ${invoice.dueDate}
        </span>
      </div>
      <div class="detail-row" style="border: none; padding-top: 15px;">
        <span class="detail-label" style="font-size: 18px;">Amount Due:</span>
        <span class="detail-value" style="font-size: 20px; font-weight: bold; color: ${isOverdue ? '#dc2626' : '#1e3a8a'};">
          ${formatCurrency(invoice.amountDue)}
        </span>
      </div>
    </div>
    
    <a href="${emailConfig.appUrl}/invoices/${invoice.invoiceId}" class="button">Pay Now</a>
    
    ${isOverdue ? `
    <div class="warning-box">
      <p style="margin: 0;"><strong>⚠️ Payment Overdue</strong></p>
      <p style="margin: 10px 0 0 0;">To avoid additional late fees and maintain good standing, please submit payment as soon as possible.</p>
    </div>
    ` : ''}
    
    <h2>Payment Options</h2>
    <ul style="margin-left: 20px; color: #4b5563;">
      <li>Pay online via our secure portal (link above)</li>
      <li>Bank transfer to account details provided in original invoice</li>
      <li>Check payable to ${emailConfig.firm.name}</li>
      <li>Contact us to arrange payment plan if needed</li>
    </ul>
    
    <h2>Questions or Payment Issues?</h2>
    <p>If you have already submitted payment, please disregard this reminder. If you're experiencing financial difficulties or have questions about this invoice, please contact us immediately:</p>
    <ul style="margin-left: 20px; color: #4b5563;">
      <li>Phone: ${emailConfig.firm.phone}</li>
      <li>Email: ${emailConfig.firm.email}</li>
    </ul>
    
    <p>We're here to work with you and find a solution.</p>
    
    <p style="margin-top: 30px;">
      Best regards,<br>
      <strong>Billing Department</strong><br>
      ${emailConfig.firm.name}
    </p>
  `;

    return createBaseEmailTemplate(
        content,
        isOverdue
            ? `Overdue Invoice Reminder: ${invoice.invoiceNumber} - ${formatCurrency(invoice.amountDue)}`
            : `Payment Reminder: Invoice ${invoice.invoiceNumber} due ${invoice.dueDate}`
    );
};
