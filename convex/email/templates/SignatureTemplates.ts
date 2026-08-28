import { createBaseEmailTemplate } from './BaseTemplate';
import { emailConfig } from '../config';

export interface SignatureRequestEmailData {
  recipientName: string;
  documentName: string;
  senderName: string;
  senderFirm: string;
  senderEmail: string;
  signingUrl: string;
  expiresAt: number;
  message?: string;
  matterTitle?: string;
}

const formatDate = (ts: number) =>
  new Date(ts).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

export const createSignatureRequestEmail = (data: SignatureRequestEmailData) => {
  const content = `
    <h1>📄 Signature Requested</h1>

    <p>Dear ${data.recipientName},</p>

    <p>
      <strong>${data.senderName}</strong> from <strong>${data.senderFirm}</strong>
      has requested your signature on the following document:
    </p>

    <div class="info-box">
      <h2 style="margin-top:0;">${data.documentName}</h2>
      ${data.matterTitle ? `<p style="margin:0;"><strong>Re:</strong> ${data.matterTitle}</p>` : ''}
    </div>

    ${data.message
      ? `<div class="message-box" style="background:#f9fafb;border-left:4px solid #6b7280;padding:16px 20px;margin:20px 0;border-radius:4px;">
          <p style="margin:0 0 6px 0;font-weight:600;color:#374151;">Message from ${data.senderName}:</p>
          <p style="margin:0;color:#4b5563;white-space:pre-wrap;">${data.message}</p>
        </div>`
      : ''}

    <p style="text-align:center;margin:30px 0;">
      <a href="${data.signingUrl}" class="button" style="font-size:16px;padding:16px 36px;">
        Review &amp; Sign Document
      </a>
    </p>

    <div class="warning-box">
      <p style="margin:0;">
        <strong>Important:</strong> This signing link will expire on
        <strong>${formatDate(data.expiresAt)}</strong>.
        Please review and sign the document before that date.
      </p>
    </div>

    <h2>What You'll Need</h2>
    <ul style="margin-left:20px;color:#4b5563;">
      <li>A few minutes to review the document</li>
      <li>A device with a touchscreen or mouse/trackpad to draw your signature</li>
      <li>A valid email address (the one this invitation was sent to)</li>
    </ul>

    <h2>Security &amp; Privacy</h2>
    <p>
      Your signature is legally binding. By signing, you agree that your electronic signature
      has the same legal effect as a handwritten signature. The signing session is recorded
      with a date, time, IP address, and device fingerprint for audit purposes.
    </p>
    <p>
      If you have questions about this document, please contact
      <strong>${data.senderName}</strong> directly at
      <a href="mailto:${data.senderEmail}">${data.senderEmail}</a>.
    </p>

    <p style="font-size:13px;color:#6b7280;margin-top:30px;">
      This email was sent by ${data.senderFirm} via LegalFlow. If you believe you received
      this in error, please disregard this email.
    </p>
  `;

  return createBaseEmailTemplate(
    content,
    `${data.senderName} has requested your signature on ${data.documentName}`,
  );
};

export interface SignatureReminderEmailData {
  recipientName: string;
  documentName: string;
  senderName: string;
  senderFirm: string;
  signingUrl: string;
  expiresAt: number;
  daysRemaining: number;
}

export const createSignatureReminderEmail = (data: SignatureReminderEmailData) => {
  const content = `
    <h1>⏰ Reminder: Signature Required</h1>

    <p>Dear ${data.recipientName},</p>

    <p>
      This is a friendly reminder that <strong>${data.senderName}</strong> from
      <strong>${data.senderFirm}</strong> is still waiting for your signature on:
    </p>

    <div class="info-box">
      <h2 style="margin-top:0;">${data.documentName}</h2>
    </div>

    <div class="warning-box">
      <p style="margin:0;">
        <strong>${data.daysRemaining} day${data.daysRemaining === 1 ? '' : 's'} remaining</strong>
        to sign before the link expires on <strong>${formatDate(data.expiresAt)}</strong>.
      </p>
    </div>

    <p style="text-align:center;margin:30px 0;">
      <a href="${data.signingUrl}" class="button">
        Sign Document Now
      </a>
    </p>

    <p style="font-size:13px;color:#6b7280;">
      If you've already signed, please disregard this reminder.
    </p>
  `;

  return createBaseEmailTemplate(
    content,
    `Reminder: Please sign ${data.documentName}`,
  );
};

export interface SignatureCompletedEmailData {
  recipientName: string;
  documentName: string;
  signerName: string;
  signerEmail: string;
  signedAt: number;
  certificateUrl?: string;
  matterTitle?: string;
}

export const createSignatureCompletedEmail = (data: SignatureCompletedEmailData) => {
  const content = `
    <h1>✅ Document Signed</h1>

    <p>Dear ${data.recipientName},</p>

    <p>
      Great news — <strong>${data.documentName}</strong> has been signed by
      <strong>${data.signerName}</strong>.
    </p>

    <div class="info-box" style="background-color: #f0fdf4; border-left-color: #10b981;">
      <h2 style="margin-top: 0; color: #10b981;">Signing Confirmation</h2>
      <div class="detail-row">
        <span class="detail-label">Document:</span>
        <span class="detail-value">${data.documentName}</span>
      </div>
      ${data.matterTitle ? `
      <div class="detail-row">
        <span class="detail-label">Matter:</span>
        <span class="detail-value">${data.matterTitle}</span>
      </div>` : ''}
      <div class="detail-row">
        <span class="detail-label">Signed by:</span>
        <span class="detail-value">${data.signerName} &lt;${data.signerEmail}&gt;</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Signed on:</span>
        <span class="detail-value">${formatDate(data.signedAt)} at ${new Date(data.signedAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</span>
      </div>
    </div>

    ${data.certificateUrl ? `
    <p style="text-align:center;margin:30px 0;">
      <a href="${data.certificateUrl}" class="button">Download Completion Certificate (PDF)</a>
    </p>
    <p style="font-size:13px;color:#6b7280;">
      The completion certificate includes the full audit trail (timestamps, IP addresses, and device fingerprints)
      to support the legal validity of the electronic signature.
    </p>` : ''}

    <p>
      The signed document is now part of the case file. No further action is required from the signer.
    </p>

    <p style="margin-top: 30px;">
      Best regards,<br>
      <strong>${data.recipientName}</strong>'s Legal Team
    </p>
  `;

  return createBaseEmailTemplate(
    content,
    `Document signed: ${data.documentName}`,
  );
};
