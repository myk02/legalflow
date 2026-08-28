"use node";

/**
 * AI-Powered Email Actions
 *
 * These actions combine AI template generation with email sending.
 * They check notification preferences, generate content via AI (with fallback to static templates),
 * and send the email via Resend.
 */

import { action, internalAction } from "../_generated/server";
import { v } from "convex/values";
import { api, internal } from "../_generated/api";
import { emailConfig } from "./config";
import { emailService } from "./service";

async function getNotificationPrefs(ctx: any, userId: string | null) {
  if (!userId) return null;
  try {
    return await ctx.runQuery(api.notificationPreferences.get, {});
  } catch {
    return null;
  }
}

async function shouldSendNotification(ctx: any, userId: string | null, prefKey: string): Promise<boolean> {
  if (!userId) return true;
  try {
    const prefs = await ctx.runQuery(api.notificationPreferences.get, {});
    if (!prefs) return true;
    return prefs[prefKey as keyof typeof prefs] ?? true;
  } catch {
    return true;
  }
}

async function shouldUseAi(ctx: any, userId: string | null): Promise<boolean> {
  if (!userId) return true;
  try {
    const prefs = await ctx.runQuery(api.notificationPreferences.get, {});
    if (!prefs) return true;
    return prefs.useAiTemplates ?? true;
  } catch {
    return true;
  }
}

function formatCurrency(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

// Static fallback templates
function fallbackAppointmentConfirmation(args: { clientName: string; appointmentDate: string; appointmentTime: string; location?: string; videoConferenceLink?: string; notes?: string }) {
  return {
    subject: `Appointment Confirmed — ${args.appointmentDate} at ${args.appointmentTime}`,
    html: `
      <!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
      <body style="margin:0;padding:0;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;background-color:#f5f5f5;">
        <table role="presentation" style="width:100%;border-collapse:collapse;">
          <tr><td align="center" style="padding:40px 0;">
            <table role="presentation" style="width:600px;max-width:100%;border-collapse:collapse;background-color:#ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.1);">
              <tr><td style="background:linear-gradient(135deg,#059669 0%,#10b981 100%);padding:40px;text-align:center;">
                <h1 style="margin:0;color:#ffffff;font-size:28px;font-weight:600;">Appointment Confirmed</h1>
                <p style="margin:10px 0 0 0;color:#ffffff;font-size:16px;opacity:0.95;">${emailConfig.firm.name}</p>
              </td></tr>
              <tr><td style="padding:40px;">
                <p style="margin:0 0 20px 0;font-size:16px;color:#374151;">Dear ${args.clientName},</p>
                <p style="margin:0 0 20px 0;color:#374151;">Your appointment has been confirmed. Here are the details:</p>
                <div style="background-color:#f0fdf4;border:2px solid #059669;border-radius:8px;padding:24px;margin-bottom:30px;">
                  <table style="width:100%;border-collapse:collapse;">
                    <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Date:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${args.appointmentDate}</td></tr>
                    <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Time:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${args.appointmentTime}</td></tr>
                    ${args.location ? `<tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Location:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${args.location}</td></tr>` : ""}
                    ${args.videoConferenceLink ? `<tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Video Link:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;"><a href="${args.videoConferenceLink}">Join Meeting</a></td></tr>` : ""}
                  </table>
                </div>
                ${args.notes ? `<p style="margin:0 0 20px 0;color:#374151;"><strong>Notes:</strong> ${args.notes}</p>` : ""}
                <p style="margin:0 0 20px 0;color:#374151;">If you need to reschedule, please contact us at least 24 hours in advance.</p>
                <p style="margin:20px 0 0 0;color:#374151;font-size:15px;">Best regards,<br><strong>${emailConfig.firm.name}</strong></p>
              </td></tr>
              <tr><td style="background-color:#f9fafb;padding:24px;text-align:center;border-top:1px solid #e5e7eb;">
                <p style="margin:0 0 8px 0;color:#6b7280;font-size:13px;">${emailConfig.firm.name}</p>
                <p style="margin:0;color:#9ca3af;font-size:12px;">${emailConfig.firm.address || ""}</p>
              </td></tr>
            </table>
          </td></tr>
        </table>
      </body></html>`,
  };
}

function fallbackAppointmentReminder(args: { clientName: string; appointmentDate: string; appointmentTime: string; location?: string; videoConferenceLink?: string }) {
  return {
    subject: `Reminder: Appointment Tomorrow — ${args.appointmentTime}`,
    html: `
      <!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
      <body style="margin:0;padding:0;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;background-color:#f5f5f5;">
        <table role="presentation" style="width:100%;border-collapse:collapse;">
          <tr><td align="center" style="padding:40px 0;">
            <table role="presentation" style="width:600px;max-width:100%;border-collapse:collapse;background-color:#ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.1);">
              <tr><td style="background:linear-gradient(135deg,#3b82f6 0%,#2563eb 100%);padding:40px;text-align:center;">
                <h1 style="margin:0;color:#ffffff;font-size:28px;font-weight:600;">Appointment Reminder</h1>
                <p style="margin:10px 0 0 0;color:#ffffff;font-size:16px;opacity:0.95;">${emailConfig.firm.name}</p>
              </td></tr>
              <tr><td style="padding:40px;">
                <p style="margin:0 0 20px 0;font-size:16px;color:#374151;">Dear ${args.clientName},</p>
                <p style="margin:0 0 20px 0;color:#374151;">This is a friendly reminder that you have an appointment tomorrow.</p>
                <div style="background-color:#eff6ff;border:2px solid #3b82f6;border-radius:8px;padding:24px;margin-bottom:30px;">
                  <table style="width:100%;border-collapse:collapse;">
                    <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Date:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${args.appointmentDate}</td></tr>
                    <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Time:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${args.appointmentTime}</td></tr>
                    ${args.location ? `<tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Location:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${args.location}</td></tr>` : ""}
                    ${args.videoConferenceLink ? `<tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Video Link:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;"><a href="${args.videoConferenceLink}">Join Meeting</a></td></tr>` : ""}
                  </table>
                </div>
                <p style="margin:20px 0 0 0;color:#374151;font-size:15px;">We look forward to seeing you.</p>
                <p style="margin:20px 0 0 0;color:#374151;font-size:15px;">Best regards,<br><strong>${emailConfig.firm.name}</strong></p>
              </td></tr>
              <tr><td style="background-color:#f9fafb;padding:24px;text-align:center;border-top:1px solid #e5e7eb;">
                <p style="margin:0 0 8px 0;color:#6b7280;font-size:13px;">${emailConfig.firm.name}</p>
              </td></tr>
            </table>
          </td></tr>
        </table>
      </body></html>`,
  };
}

function fallbackAppointmentCancellation(args: { clientName: string; appointmentDate: string; appointmentTime: string; reason?: string }) {
  return {
    subject: `Appointment Cancelled — ${args.appointmentDate}`,
    html: `
      <!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
      <body style="margin:0;padding:0;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;background-color:#f5f5f5;">
        <table role="presentation" style="width:100%;border-collapse:collapse;">
          <tr><td align="center" style="padding:40px 0;">
            <table role="presentation" style="width:600px;max-width:100%;border-collapse:collapse;background-color:#ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.1);">
              <tr><td style="background:linear-gradient(135deg,#ef4444 0%,#dc2626 100%);padding:40px;text-align:center;">
                <h1 style="margin:0;color:#ffffff;font-size:28px;font-weight:600;">Appointment Cancelled</h1>
                <p style="margin:10px 0 0 0;color:#ffffff;font-size:16px;opacity:0.95;">${emailConfig.firm.name}</p>
              </td></tr>
              <tr><td style="padding:40px;">
                <p style="margin:0 0 20px 0;font-size:16px;color:#374151;">Dear ${args.clientName},</p>
                <p style="margin:0 0 20px 0;color:#374151;">Your appointment scheduled for <strong>${args.appointmentDate} at ${args.appointmentTime}</strong> has been cancelled.</p>
                ${args.reason ? `<div style="background-color:#fef2f2;border-left:4px solid #ef4444;padding:16px;margin-bottom:24px;border-radius:4px;"><p style="margin:0;color:#991b1b;"><strong>Reason:</strong> ${args.reason}</p></div>` : ""}
                <p style="margin:0 0 20px 0;color:#374151;">Please contact us to reschedule at your convenience.</p>
                <p style="margin:20px 0 0 0;color:#374151;font-size:15px;">Best regards,<br><strong>${emailConfig.firm.name}</strong></p>
              </td></tr>
              <tr><td style="background-color:#f9fafb;padding:24px;text-align:center;border-top:1px solid #e5e7eb;">
                <p style="margin:0 0 8px 0;color:#6b7280;font-size:13px;">${emailConfig.firm.name}</p>
              </td></tr>
            </table>
          </td></tr>
        </table>
      </body></html>`,
  };
}

function fallbackInvoiceCreated(args: { clientName: string; invoiceNumber: string; invoiceDate: string; dueDate: string; total: number; currency: string; lineItems: { description?: string; quantity: number; rate: number; amount: number }[]; matterTitle?: string; paymentMethods?: string }) {
  const lineItemsHtml = args.lineItems.map(item => `<tr><td style="padding:12px;border-bottom:1px solid #e5e7eb;">${item.description || "Service"}</td><td style="padding:12px;border-bottom:1px solid #e5e7eb;text-align:center;">${item.quantity}</td><td style="padding:12px;border-bottom:1px solid #e5e7eb;text-align:right;">${formatCurrency(item.rate, args.currency)}</td><td style="padding:12px;border-bottom:1px solid #e5e7eb;text-align:right;font-weight:600;">${formatCurrency(item.amount, args.currency)}</td></tr>`).join("");

  return {
    subject: `Invoice #${args.invoiceNumber} — ${formatCurrency(args.total, args.currency)}`,
    html: `
      <!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
      <body style="margin:0;padding:0;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;background-color:#f5f5f5;">
        <table role="presentation" style="width:100%;border-collapse:collapse;">
          <tr><td align="center" style="padding:40px 0;">
            <table role="presentation" style="width:600px;max-width:100%;border-collapse:collapse;background-color:#ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.1);">
              <tr><td style="background:linear-gradient(135deg,#667eea 0%,#764ba2 100%);padding:40px;text-align:center;">
                <h1 style="margin:0;color:#ffffff;font-size:28px;font-weight:600;">Invoice #${args.invoiceNumber}</h1>
                <p style="margin:10px 0 0 0;color:#ffffff;font-size:16px;opacity:0.95;">${emailConfig.firm.name}</p>
              </td></tr>
              <tr><td style="padding:40px;">
                <p style="margin:0 0 20px 0;font-size:16px;color:#374151;">Dear ${args.clientName},</p>
                <p style="margin:0 0 20px 0;color:#374151;">Please find your invoice details below.</p>
                <div style="background-color:#f9fafb;border:2px solid #667eea;border-radius:8px;padding:24px;margin-bottom:30px;">
                  <table style="width:100%;border-collapse:collapse;">
                    <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Invoice Date:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${args.invoiceDate}</td></tr>
                    <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Due Date:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${args.dueDate}</td></tr>
                    <tr><td colspan="2" style="padding:16px 0 8px 0;border-top:2px solid #667eea;">
                      <div style="display:flex;justify-content:space-between;align-items:center;">
                        <span style="color:#111827;font-size:18px;font-weight:700;">Total Due:</span>
                        <span style="color:#059669;font-size:24px;font-weight:700;">${formatCurrency(args.total, args.currency)}</span>
                      </div>
                    </td></tr>
                  </table>
                </div>
                <h3 style="margin:0 0 16px 0;color:#111827;font-size:18px;font-weight:600;">Services Provided</h3>
                <table style="width:100%;border-collapse:collapse;margin-bottom:30px;border:1px solid #e5e7eb;">
                  <thead><tr style="background-color:#f3f4f6;"><th style="padding:12px;text-align:left;color:#374151;font-size:14px;font-weight:600;">Description</th><th style="padding:12px;text-align:center;color:#374151;font-size:14px;font-weight:600;">Qty</th><th style="padding:12px;text-align:right;color:#374151;font-size:14px;font-weight:600;">Rate</th><th style="padding:12px;text-align:right;color:#374151;font-size:14px;font-weight:600;">Amount</th></tr></thead>
                  <tbody>${lineItemsHtml}</tbody>
                </table>
                <p style="margin:20px 0 0 0;color:#374151;font-size:15px;">Please arrange payment by the due date.</p>
                <p style="margin:20px 0 0 0;color:#374151;font-size:15px;">Best regards,<br><strong>${emailConfig.firm.name}</strong></p>
              </td></tr>
              <tr><td style="background-color:#f9fafb;padding:24px;text-align:center;border-top:1px solid #e5e7eb;">
                <p style="margin:0 0 8px 0;color:#6b7280;font-size:13px;">${emailConfig.firm.name}</p>
              </td></tr>
            </table>
          </td></tr>
        </table>
      </body></html>`,
  };
}

function fallbackInvoiceOverdue(args: { clientName: string; invoiceNumber: string; dueDate: string; total: number; currency: string; daysOverdue: number; matterTitle?: string }) {
  return {
    subject: `Payment Overdue: Invoice #${args.invoiceNumber} — ${formatCurrency(args.total, args.currency)}`,
    html: `
      <!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
      <body style="margin:0;padding:0;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;background-color:#f5f5f5;">
        <table role="presentation" style="width:100%;border-collapse:collapse;">
          <tr><td align="center" style="padding:40px 0;">
            <table role="presentation" style="width:600px;max-width:100%;border-collapse:collapse;background-color:#ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.1);">
              <tr><td style="background:linear-gradient(135deg,#ef4444 0%,#dc2626 100%);padding:40px;text-align:center;">
                <h1 style="margin:0;color:#ffffff;font-size:28px;font-weight:600;">Payment Overdue</h1>
                <p style="margin:10px 0 0 0;color:#ffffff;font-size:16px;opacity:0.95;">${emailConfig.firm.name}</p>
              </td></tr>
              <tr><td style="padding:40px;">
                <p style="margin:0 0 20px 0;font-size:16px;color:#374151;">Dear ${args.clientName},</p>
                <div style="background-color:#fef2f2;border-left:4px solid #ef4444;padding:16px;margin-bottom:24px;border-radius:4px;">
                  <p style="margin:0;color:#991b1b;font-weight:600;">This invoice is ${args.daysOverdue} day${args.daysOverdue !== 1 ? "s" : ""} overdue</p>
                </div>
                <div style="background-color:#f9fafb;border:2px solid #ef4444;border-radius:8px;padding:24px;margin-bottom:30px;">
                  <table style="width:100%;border-collapse:collapse;">
                    <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Invoice Number:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${args.invoiceNumber}</td></tr>
                    <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Due Date:</td><td style="padding:8px 0;color:#dc2626;font-size:14px;font-weight:600;text-align:right;">${args.dueDate}</td></tr>
                    <tr><td colspan="2" style="padding:16px 0 8px 0;border-top:2px solid #ef4444;">
                      <div style="display:flex;justify-content:space-between;align-items:center;">
                        <span style="color:#111827;font-size:18px;font-weight:700;">Amount Due:</span>
                        <span style="color:#dc2626;font-size:24px;font-weight:700;">${formatCurrency(args.total, args.currency)}</span>
                      </div>
                    </td></tr>
                  </table>
                </div>
                <p style="margin:20px 0 0 0;color:#374151;font-size:15px;">Please submit payment as soon as possible. If you have already paid, please disregard this reminder.</p>
                <p style="margin:20px 0 0 0;color:#374151;font-size:15px;">Best regards,<br><strong>${emailConfig.firm.name}</strong></p>
              </td></tr>
              <tr><td style="background-color:#f9fafb;padding:24px;text-align:center;border-top:1px solid #e5e7eb;">
                <p style="margin:0 0 8px 0;color:#6b7280;font-size:13px;">${emailConfig.firm.name}</p>
              </td></tr>
            </table>
          </td></tr>
        </table>
      </body></html>`,
  };
}

function fallbackPaymentReceipt(args: { clientName: string; amount: number; currency: string; paymentDate: string; paymentMethod: string; reference?: string; receiptNumber: string; invoiceNumber?: string; remainingBalance?: number }) {
  return {
    subject: `Payment Receipt — ${args.receiptNumber}`,
    html: `
      <!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
      <body style="margin:0;padding:0;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;background-color:#f5f5f5;">
        <table role="presentation" style="width:100%;border-collapse:collapse;">
          <tr><td align="center" style="padding:40px 0;">
            <table role="presentation" style="width:600px;max-width:100%;border-collapse:collapse;background-color:#ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.1);">
              <tr><td style="background:linear-gradient(135deg,#059669 0%,#10b981 100%);padding:40px;text-align:center;">
                <h1 style="margin:0;color:#ffffff;font-size:28px;font-weight:600;">Payment Receipt</h1>
                <p style="margin:10px 0 0 0;color:#ffffff;font-size:16px;opacity:0.95;">${emailConfig.firm.name}</p>
              </td></tr>
              <tr><td style="padding:40px;">
                <p style="margin:0 0 20px 0;font-size:16px;color:#374151;">Dear ${args.clientName},</p>
                <p style="margin:0 0 20px 0;color:#374151;">Thank you for your payment. Here are your receipt details:</p>
                <div style="background-color:#f0fdf4;border:2px solid #059669;border-radius:8px;padding:24px;margin-bottom:30px;">
                  <table style="width:100%;border-collapse:collapse;">
                    <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Receipt Number:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${args.receiptNumber}</td></tr>
                    <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Payment Date:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${args.paymentDate}</td></tr>
                    <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Payment Method:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${args.paymentMethod}</td></tr>
                    ${args.reference ? `<tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Reference:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${args.reference}</td></tr>` : ""}
                    ${args.invoiceNumber ? `<tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Invoice Number:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${args.invoiceNumber}</td></tr>` : ""}
                    <tr><td colspan="2" style="padding:16px 0 8px 0;border-top:2px solid #059669;">
                      <div style="display:flex;justify-content:space-between;align-items:center;">
                        <span style="color:#111827;font-size:18px;font-weight:700;">Amount Paid:</span>
                        <span style="color:#059669;font-size:24px;font-weight:700;">${formatCurrency(args.amount, args.currency)}</span>
                      </div>
                    </td></tr>
                    ${args.remainingBalance !== undefined && args.remainingBalance > 0 ? `<tr><td colspan="2" style="padding:8px 0;color:#dc2626;font-size:14px;"><strong>Remaining Balance:</strong> ${formatCurrency(args.remainingBalance, args.currency)}</td></tr>` : ""}
                  </table>
                </div>
                <p style="margin:20px 0 0 0;color:#374151;font-size:15px;">Thank you for your business. We appreciate your trust in ${emailConfig.firm.name}.</p>
                <p style="margin:20px 0 0 0;color:#374151;font-size:15px;">Best regards,<br><strong>${emailConfig.firm.name}</strong></p>
              </td></tr>
              <tr><td style="background-color:#f9fafb;padding:24px;text-align:center;border-top:1px solid #e5e7eb;">
                <p style="margin:0 0 8px 0;color:#6b7280;font-size:13px;">${emailConfig.firm.name}</p>
              </td></tr>
            </table>
          </td></tr>
        </table>
      </body></html>`,
  };
}

function fallbackTaskUpcoming(args: { assigneeName: string; taskTitle: string; dueDate: string; priority: string; matterTitle?: string; taskDescription?: string }) {
  return {
    subject: `Task Reminder: ${args.taskTitle} — Due ${args.dueDate}`,
    html: `
      <!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
      <body style="margin:0;padding:0;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;background-color:#f5f5f5;">
        <table role="presentation" style="width:100%;border-collapse:collapse;">
          <tr><td align="center" style="padding:40px 0;">
            <table role="presentation" style="width:600px;max-width:100%;border-collapse:collapse;background-color:#ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.1);">
              <tr><td style="background:linear-gradient(135deg,#f59e0b 0%,#d97706 100%);padding:40px;text-align:center;">
                <h1 style="margin:0;color:#ffffff;font-size:28px;font-weight:600;">Task Reminder</h1>
                <p style="margin:10px 0 0 0;color:#ffffff;font-size:16px;opacity:0.95;">${emailConfig.firm.name}</p>
              </td></tr>
              <tr><td style="padding:40px;">
                <p style="margin:0 0 20px 0;font-size:16px;color:#374151;">Hi ${args.assigneeName},</p>
                <p style="margin:0 0 20px 0;color:#374151;">This is a reminder about an upcoming task.</p>
                <div style="background-color:#fffbeb;border:2px solid #f59e0b;border-radius:8px;padding:24px;margin-bottom:30px;">
                  <table style="width:100%;border-collapse:collapse;">
                    <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Task:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${args.taskTitle}</td></tr>
                    <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Due Date:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${args.dueDate}</td></tr>
                    <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Priority:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${args.priority}</td></tr>
                    ${args.matterTitle ? `<tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Matter:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${args.matterTitle}</td></tr>` : ""}
                  </table>
                </div>
                ${args.taskDescription ? `<p style="margin:0 0 20px 0;color:#374151;"><strong>Description:</strong> ${args.taskDescription}</p>` : ""}
                <p style="margin:20px 0 0 0;color:#374151;font-size:15px;">Best regards,<br><strong>${emailConfig.firm.name}</strong></p>
              </td></tr>
              <tr><td style="background-color:#f9fafb;padding:24px;text-align:center;border-top:1px solid #e5e7eb;">
                <p style="margin:0 0 8px 0;color:#6b7280;font-size:13px;">${emailConfig.firm.name}</p>
              </td></tr>
            </table>
          </td></tr>
        </table>
      </body></html>`,
  };
}

function fallbackTaskOverdue(args: { assigneeName: string; taskTitle: string; dueDate: string; daysOverdue: number; priority: string; matterTitle?: string; taskDescription?: string }) {
  return {
    subject: `OVERDUE TASK: ${args.taskTitle} — ${args.daysOverdue} day${args.daysOverdue !== 1 ? "s" : ""} overdue`,
    html: `
      <!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
      <body style="margin:0;padding:0;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;background-color:#f5f5f5;">
        <table role="presentation" style="width:100%;border-collapse:collapse;">
          <tr><td align="center" style="padding:40px 0;">
            <table role="presentation" style="width:600px;max-width:100%;border-collapse:collapse;background-color:#ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.1);">
              <tr><td style="background:linear-gradient(135deg,#ef4444 0%,#dc2626 100%);padding:40px;text-align:center;">
                <h1 style="margin:0;color:#ffffff;font-size:28px;font-weight:600;">Overdue Task</h1>
                <p style="margin:10px 0 0 0;color:#ffffff;font-size:16px;opacity:0.95;">${emailConfig.firm.name}</p>
              </td></tr>
              <tr><td style="padding:40px;">
                <p style="margin:0 0 20px 0;font-size:16px;color:#374151;">Hi ${args.assigneeName},</p>
                <div style="background-color:#fef2f2;border-left:4px solid #ef4444;padding:16px;margin-bottom:24px;border-radius:4px;">
                  <p style="margin:0;color:#991b1b;font-weight:600;">This task is ${args.daysOverdue} day${args.daysOverdue !== 1 ? "s" : ""} overdue</p>
                </div>
                <div style="background-color:#f9fafb;border:2px solid #ef4444;border-radius:8px;padding:24px;margin-bottom:30px;">
                  <table style="width:100%;border-collapse:collapse;">
                    <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Task:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${args.taskTitle}</td></tr>
                    <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Original Due Date:</td><td style="padding:8px 0;color:#dc2626;font-size:14px;font-weight:600;text-align:right;">${args.dueDate}</td></tr>
                    <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Priority:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${args.priority}</td></tr>
                    ${args.matterTitle ? `<tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Matter:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${args.matterTitle}</td></tr>` : ""}
                  </table>
                </div>
                ${args.taskDescription ? `<p style="margin:0 0 20px 0;color:#374151;"><strong>Description:</strong> ${args.taskDescription}</p>` : ""}
                <p style="margin:20px 0 0 0;color:#374151;font-size:15px;">Please address this task as soon as possible.</p>
                <p style="margin:20px 0 0 0;color:#374151;font-size:15px;">Best regards,<br><strong>${emailConfig.firm.name}</strong></p>
              </td></tr>
              <tr><td style="background-color:#f9fafb;padding:24px;text-align:center;border-top:1px solid #e5e7eb;">
                <p style="margin:0 0 8px 0;color:#6b7280;font-size:13px;">${emailConfig.firm.name}</p>
              </td></tr>
            </table>
          </td></tr>
        </table>
      </body></html>`,
  };
}

function fallbackWeeklyDigest(args: { recipientName: string; weekStart: string; weekEnd: string; upcomingAppointments: string; overdueTasks: string; upcomingTasks: string; pendingInvoices: string; overdueInvoices: string; recentCaseUpdates: string; newClients: string; totalRevenue?: string; outstandingBalance?: string }) {
  return {
    subject: `Weekly Digest: ${args.weekStart} - ${args.weekEnd}`,
    html: `
      <!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
      <body style="margin:0;padding:0;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;background-color:#f5f5f5;">
        <table role="presentation" style="width:100%;border-collapse:collapse;">
          <tr><td align="center" style="padding:40px 0;">
            <table role="presentation" style="width:600px;max-width:100%;border-collapse:collapse;background-color:#ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.1);">
              <tr><td style="background:linear-gradient(135deg,#6366f1 0%,#4f46e5 100%);padding:40px;text-align:center;">
                <h1 style="margin:0;color:#ffffff;font-size:28px;font-weight:600;">Weekly Digest</h1>
                <p style="margin:10px 0 0 0;color:#ffffff;font-size:16px;opacity:0.95;">${args.weekStart} - ${args.weekEnd}</p>
              </td></tr>
              <tr><td style="padding:40px;">
                <p style="margin:0 0 20px 0;font-size:16px;color:#374151;">Hi ${args.recipientName},</p>
                <p style="margin:0 0 20px 0;color:#374151;">Here's your weekly summary:</p>
                ${args.totalRevenue ? `<div style="background-color:#f0fdf4;border:2px solid #059669;border-radius:8px;padding:24px;margin-bottom:20px;"><p style="margin:0;color:#059669;font-size:18px;font-weight:700;">Revenue This Week: ${args.totalRevenue}</p>${args.outstandingBalance ? `<p style="margin:8px 0 0 0;color:#6b7280;font-size:14px;">Outstanding: ${args.outstandingBalance}</p>` : ""}</div>` : ""}
                <h3 style="margin:20px 0 10px 0;color:#111827;">Upcoming Appointments</h3><div style="background-color:#f9fafb;padding:16px;border-radius:8px;margin-bottom:20px;">${args.upcomingAppointments || "None"}</div>
                <h3 style="margin:20px 0 10px 0;color:#111827;">Overdue Tasks</h3><div style="background-color:#fef2f2;padding:16px;border-radius:8px;margin-bottom:20px;">${args.overdueTasks || "None"}</div>
                <h3 style="margin:20px 0 10px 0;color:#111827;">Upcoming Tasks</h3><div style="background-color:#fffbeb;padding:16px;border-radius:8px;margin-bottom:20px;">${args.upcomingTasks || "None"}</div>
                <h3 style="margin:20px 0 10px 0;color:#111827;">Pending Invoices</h3><div style="background-color:#f9fafb;padding:16px;border-radius:8px;margin-bottom:20px;">${args.pendingInvoices || "None"}</div>
                <h3 style="margin:20px 0 10px 0;color:#111827;">Overdue Invoices</h3><div style="background-color:#fef2f2;padding:16px;border-radius:8px;margin-bottom:20px;">${args.overdueInvoices || "None"}</div>
                <h3 style="margin:20px 0 10px 0;color:#111827;">Recent Case Updates</h3><div style="background-color:#f9fafb;padding:16px;border-radius:8px;margin-bottom:20px;">${args.recentCaseUpdates || "None"}</div>
                <h3 style="margin:20px 0 10px 0;color:#111827;">New Clients</h3><div style="background-color:#f0fdf4;padding:16px;border-radius:8px;margin-bottom:20px;">${args.newClients || "None"}</div>
                <p style="margin:20px 0 0 0;color:#374151;font-size:15px;">Best regards,<br><strong>${emailConfig.firm.name}</strong></p>
              </td></tr>
              <tr><td style="background-color:#f9fafb;padding:24px;text-align:center;border-top:1px solid #e5e7eb;">
                <p style="margin:0 0 8px 0;color:#6b7280;font-size:13px;">${emailConfig.firm.name}</p>
              </td></tr>
            </table>
          </td></tr>
        </table>
      </body></html>`,
  };
}

function fallbackCaseUpdate(args: { clientName: string; matterTitle: string; matterNumber: string; matterType: string; currentStatus: string; previousStatus?: string; updateDescription: string; nextSteps?: string; actionItems?: string[]; attorneyName: string; attorneyEmail: string; attorneyPhone: string; updateDate: string }) {
  const actionItemsHtml = args.actionItems && args.actionItems.length > 0
    ? `<ul>${args.actionItems.map(item => `<li>${item}</li>`).join("")}</ul>`
    : "";

  return {
    subject: `Case Update: ${args.matterTitle} — ${args.currentStatus}`,
    html: `
      <!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
      <body style="margin:0;padding:0;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;background-color:#f5f5f5;">
        <table role="presentation" style="width:100%;border-collapse:collapse;">
          <tr><td align="center" style="padding:40px 0;">
            <table role="presentation" style="width:600px;max-width:100%;border-collapse:collapse;background-color:#ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.1);">
              <tr><td style="background:linear-gradient(135deg,#6366f1 0%,#4f46e5 100%);padding:40px;text-align:center;">
                <h1 style="margin:0;color:#ffffff;font-size:28px;font-weight:600;">Case Status Update</h1>
                <p style="margin:10px 0 0 0;color:#ffffff;font-size:16px;opacity:0.95;">${emailConfig.firm.name}</p>
              </td></tr>
              <tr><td style="padding:40px;">
                <p style="margin:0 0 20px 0;font-size:16px;color:#374151;">Dear ${args.clientName},</p>
                <p style="margin:0 0 20px 0;color:#374151;">There is an update on your matter <strong>"${args.matterTitle}"</strong> (#${args.matterNumber}).</p>
                <div style="background-color:#f9fafb;border:2px solid #6366f1;border-radius:8px;padding:24px;margin-bottom:30px;">
                  <table style="width:100%;border-collapse:collapse;">
                    <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Matter Type:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${args.matterType}</td></tr>
                    <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Current Status:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${args.currentStatus}</td></tr>
                    ${args.previousStatus ? `<tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Previous Status:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${args.previousStatus}</td></tr>` : ""}
                    <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Update Date:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${args.updateDate}</td></tr>
                  </table>
                </div>
                <h3 style="margin:0 0 10px 0;color:#111827;">Update</h3>
                <p style="margin:0 0 20px 0;color:#374151;">${args.updateDescription}</p>
                ${args.nextSteps ? `<h3 style="margin:0 0 10px 0;color:#111827;">Next Steps</h3><p style="margin:0 0 20px 0;color:#374151;">${args.nextSteps}</p>` : ""}
                ${actionItemsHtml ? `<h3 style="margin:0 0 10px 0;color:#111827;">Action Items</h3>${actionItemsHtml}` : ""}
                <div style="background-color:#f9fafb;padding:20px;border-radius:8px;margin-top:30px;">
                  <p style="margin:0 0 8px 0;color:#374151;"><strong>Your Attorney:</strong> ${args.attorneyName}</p>
                  <p style="margin:0 0 4px 0;color:#374151;">${args.attorneyEmail}</p>
                  <p style="margin:0;color:#374151;">${args.attorneyPhone}</p>
                </div>
                <p style="margin:20px 0 0 0;color:#374151;font-size:15px;">Best regards,<br><strong>${emailConfig.firm.name}</strong></p>
              </td></tr>
              <tr><td style="background-color:#f9fafb;padding:24px;text-align:center;border-top:1px solid #e5e7eb;">
                <p style="margin:0 0 8px 0;color:#6b7280;font-size:13px;">${emailConfig.firm.name}</p>
              </td></tr>
            </table>
          </td></tr>
        </table>
      </body></html>`,
  };
}

function fallbackClientWelcome(args: { clientFirstName: string; clientLastName: string; matterType: string; matterTitle?: string; matterNumber?: string; assignedAttorneyName?: string; assignedAttorneyEmail?: string; assignedAttorneyPhone?: string }) {
  return {
    subject: `Welcome to ${emailConfig.firm.name}`,
    html: `
      <!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
      <body style="margin:0;padding:0;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;background-color:#f5f5f5;">
        <table role="presentation" style="width:100%;border-collapse:collapse;">
          <tr><td align="center" style="padding:40px 0;">
            <table role="presentation" style="width:600px;max-width:100%;border-collapse:collapse;background-color:#ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.1);">
              <tr><td style="background:linear-gradient(135deg,#059669 0%,#10b981 100%);padding:40px;text-align:center;">
                <h1 style="margin:0;color:#ffffff;font-size:28px;font-weight:600;">Welcome to ${emailConfig.firm.name}</h1>
              </td></tr>
              <tr><td style="padding:40px;">
                <p style="margin:0 0 20px 0;font-size:16px;color:#374151;">Dear ${args.clientFirstName},</p>
                <p style="margin:0 0 20px 0;color:#374151;">Thank you for choosing ${emailConfig.firm.name} for your legal needs. We are committed to providing you with excellent representation.</p>
                <div style="background-color:#f0fdf4;border:2px solid #059669;border-radius:8px;padding:24px;margin-bottom:30px;">
                  <h3 style="margin:0 0 16px 0;color:#111827;">Your Matter Details</h3>
                  <table style="width:100%;border-collapse:collapse;">
                    <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Matter Type:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${args.matterType}</td></tr>
                    ${args.matterTitle ? `<tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Matter Title:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${args.matterTitle}</td></tr>` : ""}
                    ${args.matterNumber ? `<tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Matter Number:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${args.matterNumber}</td></tr>` : ""}
                    ${args.assignedAttorneyName ? `<tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Assigned Attorney:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${args.assignedAttorneyName}</td></tr>` : ""}
                    ${args.assignedAttorneyEmail ? `<tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Attorney Email:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${args.assignedAttorneyEmail}</td></tr>` : ""}
                    ${args.assignedAttorneyPhone ? `<tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Attorney Phone:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${args.assignedAttorneyPhone}</td></tr>` : ""}
                  </table>
                </div>
                <p style="margin:0 0 20px 0;color:#374151;">If you have any questions, please don't hesitate to contact us.</p>
                <p style="margin:20px 0 0 0;color:#374151;font-size:15px;">Best regards,<br><strong>${emailConfig.firm.name}</strong></p>
              </td></tr>
              <tr><td style="background-color:#f9fafb;padding:24px;text-align:center;border-top:1px solid #e5e7eb;">
                <p style="margin:0 0 8px 0;color:#6b7280;font-size:13px;">${emailConfig.firm.name}</p>
              </td></tr>
            </table>
          </td></tr>
        </table>
      </body></html>`,
  };
}

// AI-Powered Action: Appointment Confirmation
export const sendAiAppointmentConfirmation = action({
  args: {
    to: v.string(),
    clientName: v.string(),
    appointmentTitle: v.string(),
    appointmentDate: v.string(),
    appointmentTime: v.string(),
    location: v.optional(v.string()),
    videoConferenceLink: v.optional(v.string()),
    notes: v.optional(v.string()),
    matterTitle: v.optional(v.string()),
    matterType: v.optional(v.string()),
    userId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const enabled = await shouldSendNotification(ctx, args.userId ?? null, "appointmentConfirmation");
    if (!enabled) return { success: true, skipped: true, reason: "Notifications disabled" };

    const useAi = await shouldUseAi(ctx, args.userId ?? null);

    try {
      let result: { subject: string; html: string };

      if (useAi) {
        try {
          result = await ctx.runAction(api.email.aiNotificationTemplates.generateAppointmentConfirmation, {
            clientName: args.clientName,
            clientEmail: args.to,
            appointmentTitle: args.appointmentTitle,
            appointmentDate: args.appointmentDate,
            appointmentTime: args.appointmentTime,
            location: args.location,
            videoConferenceLink: args.videoConferenceLink,
            notes: args.notes,
            matterTitle: args.matterTitle,
            matterType: args.matterType,
          });
        } catch {
          result = fallbackAppointmentConfirmation(args);
        }
      } else {
        result = fallbackAppointmentConfirmation(args);
      }

      const emailResult = await emailService.sendEmail({
        to: args.to,
        subject: result.subject,
        html: result.html,
      });

      return { success: emailResult.success, emailId: emailResult.emailId };
    } catch (error) {
      console.error("Failed to send AI appointment confirmation:", error);
      return { success: false, error: String(error) };
    }
  },
});

// AI-Powered Action: Appointment Reminder
export const sendAiAppointmentReminder = action({
  args: {
    to: v.string(),
    clientName: v.string(),
    appointmentTitle: v.string(),
    appointmentDate: v.string(),
    appointmentTime: v.string(),
    location: v.optional(v.string()),
    videoConferenceLink: v.optional(v.string()),
    notes: v.optional(v.string()),
    matterTitle: v.optional(v.string()),
    userId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const enabled = await shouldSendNotification(ctx, args.userId ?? null, "appointmentReminder");
    if (!enabled) return { success: true, skipped: true, reason: "Notifications disabled" };

    const useAi = await shouldUseAi(ctx, args.userId ?? null);

    try {
      let result: { subject: string; html: string };

      if (useAi) {
        try {
          result = await ctx.runAction(api.email.aiNotificationTemplates.generateAppointmentReminder, {
            clientName: args.clientName,
            clientEmail: args.to,
            appointmentTitle: args.appointmentTitle,
            appointmentDate: args.appointmentDate,
            appointmentTime: args.appointmentTime,
            location: args.location,
            videoConferenceLink: args.videoConferenceLink,
            notes: args.notes,
            matterTitle: args.matterTitle,
          });
        } catch {
          result = fallbackAppointmentReminder(args);
        }
      } else {
        result = fallbackAppointmentReminder(args);
      }

      const emailResult = await emailService.sendEmail({
        to: args.to,
        subject: result.subject,
        html: result.html,
      });

      return { success: emailResult.success, emailId: emailResult.emailId };
    } catch (error) {
      console.error("Failed to send AI appointment reminder:", error);
      return { success: false, error: String(error) };
    }
  },
});

// AI-Powered Action: Appointment Cancellation
export const sendAiAppointmentCancellation = action({
  args: {
    to: v.string(),
    clientName: v.string(),
    appointmentTitle: v.string(),
    appointmentDate: v.string(),
    appointmentTime: v.string(),
    reason: v.optional(v.string()),
    matterTitle: v.optional(v.string()),
    userId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const enabled = await shouldSendNotification(ctx, args.userId ?? null, "appointmentCancellation");
    if (!enabled) return { success: true, skipped: true, reason: "Notifications disabled" };

    const useAi = await shouldUseAi(ctx, args.userId ?? null);

    try {
      let result: { subject: string; html: string };

      if (useAi) {
        try {
          result = await ctx.runAction(api.email.aiNotificationTemplates.generateAppointmentCancellation, {
            clientName: args.clientName,
            clientEmail: args.to,
            appointmentTitle: args.appointmentTitle,
            appointmentDate: args.appointmentDate,
            appointmentTime: args.appointmentTime,
            reason: args.reason,
            matterTitle: args.matterTitle,
          });
        } catch {
          result = fallbackAppointmentCancellation(args);
        }
      } else {
        result = fallbackAppointmentCancellation(args);
      }

      const emailResult = await emailService.sendEmail({
        to: args.to,
        subject: result.subject,
        html: result.html,
      });

      return { success: emailResult.success, emailId: emailResult.emailId };
    } catch (error) {
      console.error("Failed to send AI appointment cancellation:", error);
      return { success: false, error: String(error) };
    }
  },
});

// AI-Powered Action: Invoice Created
export const sendAiInvoiceCreated = action({
  args: {
    to: v.string(),
    clientName: v.string(),
    invoiceNumber: v.string(),
    invoiceDate: v.string(),
    dueDate: v.string(),
    subtotal: v.number(),
    tax: v.optional(v.number()),
    total: v.number(),
    currency: v.string(),
    lineItems: v.array(v.object({
      description: v.optional(v.string()),
      quantity: v.number(),
      rate: v.number(),
      amount: v.number(),
    })),
    matterTitle: v.optional(v.string()),
    paymentMethods: v.optional(v.string()),
    userId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const enabled = await shouldSendNotification(ctx, args.userId ?? null, "invoiceCreated");
    if (!enabled) return { success: true, skipped: true, reason: "Notifications disabled" };

    const useAi = await shouldUseAi(ctx, args.userId ?? null);

    try {
      let result: { subject: string; html: string };

      if (useAi) {
        try {
          result = await ctx.runAction(api.email.aiNotificationTemplates.generateInvoiceCreated, {
            clientName: args.clientName,
            clientEmail: args.to,
            invoiceNumber: args.invoiceNumber,
            invoiceDate: args.invoiceDate,
            dueDate: args.dueDate,
            subtotal: args.subtotal,
            tax: args.tax,
            total: args.total,
            currency: args.currency,
            lineItems: args.lineItems,
            matterTitle: args.matterTitle,
            paymentMethods: args.paymentMethods,
          });
        } catch {
          result = fallbackInvoiceCreated(args);
        }
      } else {
        result = fallbackInvoiceCreated(args);
      }

      const emailResult = await emailService.sendEmail({
        to: args.to,
        subject: result.subject,
        html: result.html,
      });

      return { success: emailResult.success, emailId: emailResult.emailId };
    } catch (error) {
      console.error("Failed to send AI invoice email:", error);
      return { success: false, error: String(error) };
    }
  },
});

// AI-Powered Action: Invoice Overdue
export const sendAiInvoiceOverdue = action({
  args: {
    to: v.string(),
    clientName: v.string(),
    invoiceNumber: v.string(),
    invoiceDate: v.string(),
    dueDate: v.string(),
    total: v.number(),
    currency: v.string(),
    daysOverdue: v.number(),
    matterTitle: v.optional(v.string()),
    userId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const enabled = await shouldSendNotification(ctx, args.userId ?? null, "invoiceOverdue");
    if (!enabled) return { success: true, skipped: true, reason: "Notifications disabled" };

    const useAi = await shouldUseAi(ctx, args.userId ?? null);

    try {
      let result: { subject: string; html: string };

      if (useAi) {
        try {
          result = await ctx.runAction(api.email.aiNotificationTemplates.generateInvoiceOverdue, {
            clientName: args.clientName,
            clientEmail: args.to,
            invoiceNumber: args.invoiceNumber,
            invoiceDate: args.invoiceDate,
            dueDate: args.dueDate,
            total: args.total,
            currency: args.currency,
            daysOverdue: args.daysOverdue,
            matterTitle: args.matterTitle,
          });
        } catch {
          result = fallbackInvoiceOverdue(args);
        }
      } else {
        result = fallbackInvoiceOverdue(args);
      }

      const emailResult = await emailService.sendEmail({
        to: args.to,
        subject: result.subject,
        html: result.html,
      });

      return { success: emailResult.success, emailId: emailResult.emailId };
    } catch (error) {
      console.error("Failed to send AI overdue invoice email:", error);
      return { success: false, error: String(error) };
    }
  },
});

// AI-Powered Action: Payment Receipt
export const sendAiPaymentReceipt = action({
  args: {
    to: v.string(),
    clientName: v.string(),
    amount: v.number(),
    currency: v.string(),
    paymentDate: v.string(),
    paymentMethod: v.string(),
    reference: v.optional(v.string()),
    receiptNumber: v.string(),
    invoiceNumber: v.optional(v.string()),
    remainingBalance: v.optional(v.number()),
    userId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const enabled = await shouldSendNotification(ctx, args.userId ?? null, "paymentReceipt");
    if (!enabled) return { success: true, skipped: true, reason: "Notifications disabled" };

    const useAi = await shouldUseAi(ctx, args.userId ?? null);

    try {
      let result: { subject: string; html: string };

      if (useAi) {
        try {
          result = await ctx.runAction(api.email.aiNotificationTemplates.generatePaymentReceipt, {
            clientName: args.clientName,
            clientEmail: args.to,
            amount: args.amount,
            currency: args.currency,
            paymentDate: args.paymentDate,
            paymentMethod: args.paymentMethod,
            reference: args.reference,
            receiptNumber: args.receiptNumber,
            invoiceNumber: args.invoiceNumber,
            remainingBalance: args.remainingBalance,
          });
        } catch {
          result = fallbackPaymentReceipt(args);
        }
      } else {
        result = fallbackPaymentReceipt(args);
      }

      const emailResult = await emailService.sendEmail({
        to: args.to,
        subject: result.subject,
        html: result.html,
      });

      return { success: emailResult.success, emailId: emailResult.emailId };
    } catch (error) {
      console.error("Failed to send AI payment receipt:", error);
      return { success: false, error: String(error) };
    }
  },
});

// AI-Powered Action: Task Upcoming
export const sendAiTaskUpcoming = action({
  args: {
    to: v.string(),
    assigneeName: v.string(),
    taskTitle: v.string(),
    taskDescription: v.optional(v.string()),
    dueDate: v.string(),
    priority: v.string(),
    matterTitle: v.optional(v.string()),
    clientName: v.optional(v.string()),
    userId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const enabled = await shouldSendNotification(ctx, args.userId ?? null, "taskUpcoming");
    if (!enabled) return { success: true, skipped: true, reason: "Notifications disabled" };

    const useAi = await shouldUseAi(ctx, args.userId ?? null);

    try {
      let result: { subject: string; html: string };

      if (useAi) {
        try {
          result = await ctx.runAction(api.email.aiNotificationTemplates.generateTaskUpcoming, {
            assigneeName: args.assigneeName,
            assigneeEmail: args.to,
            taskTitle: args.taskTitle,
            taskDescription: args.taskDescription,
            dueDate: args.dueDate,
            priority: args.priority,
            matterTitle: args.matterTitle,
            clientName: args.clientName,
          });
        } catch {
          result = fallbackTaskUpcoming(args);
        }
      } else {
        result = fallbackTaskUpcoming(args);
      }

      const emailResult = await emailService.sendEmail({
        to: args.to,
        subject: result.subject,
        html: result.html,
      });

      return { success: emailResult.success, emailId: emailResult.emailId };
    } catch (error) {
      console.error("Failed to send AI task upcoming reminder:", error);
      return { success: false, error: String(error) };
    }
  },
});

// AI-Powered Action: Task Overdue
export const sendAiTaskOverdue = action({
  args: {
    to: v.string(),
    assigneeName: v.string(),
    taskTitle: v.string(),
    taskDescription: v.optional(v.string()),
    dueDate: v.string(),
    daysOverdue: v.number(),
    priority: v.string(),
    matterTitle: v.optional(v.string()),
    clientName: v.optional(v.string()),
    userId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const enabled = await shouldSendNotification(ctx, args.userId ?? null, "taskOverdue");
    if (!enabled) return { success: true, skipped: true, reason: "Notifications disabled" };

    const useAi = await shouldUseAi(ctx, args.userId ?? null);

    try {
      let result: { subject: string; html: string };

      if (useAi) {
        try {
          result = await ctx.runAction(api.email.aiNotificationTemplates.generateTaskOverdue, {
            assigneeName: args.assigneeName,
            assigneeEmail: args.to,
            taskTitle: args.taskTitle,
            taskDescription: args.taskDescription,
            dueDate: args.dueDate,
            daysOverdue: args.daysOverdue,
            priority: args.priority,
            matterTitle: args.matterTitle,
            clientName: args.clientName,
          });
        } catch {
          result = fallbackTaskOverdue(args);
        }
      } else {
        result = fallbackTaskOverdue(args);
      }

      const emailResult = await emailService.sendEmail({
        to: args.to,
        subject: result.subject,
        html: result.html,
      });

      return { success: emailResult.success, emailId: emailResult.emailId };
    } catch (error) {
      console.error("Failed to send AI task overdue reminder:", error);
      return { success: false, error: String(error) };
    }
  },
});

// AI-Powered Action: Case Update
export const sendAiCaseUpdate = action({
  args: {
    to: v.string(),
    clientName: v.string(),
    matterTitle: v.string(),
    matterNumber: v.string(),
    matterType: v.string(),
    currentStatus: v.string(),
    previousStatus: v.optional(v.string()),
    updateDescription: v.string(),
    nextSteps: v.optional(v.string()),
    actionItems: v.optional(v.array(v.string())),
    attorneyName: v.string(),
    attorneyEmail: v.string(),
    attorneyPhone: v.string(),
    updateDate: v.string(),
    userId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const enabled = await shouldSendNotification(ctx, args.userId ?? null, "caseUpdate");
    if (!enabled) return { success: true, skipped: true, reason: "Notifications disabled" };

    const useAi = await shouldUseAi(ctx, args.userId ?? null);

    try {
      let result: { subject: string; html: string };

      if (useAi) {
        try {
          result = await ctx.runAction(api.email.aiNotificationTemplates.generateCaseUpdate, {
            clientName: args.clientName,
            clientEmail: args.to,
            matterTitle: args.matterTitle,
            matterNumber: args.matterNumber,
            matterType: args.matterType,
            currentStatus: args.currentStatus,
            previousStatus: args.previousStatus,
            updateDescription: args.updateDescription,
            nextSteps: args.nextSteps,
            actionItems: args.actionItems,
            attorneyName: args.attorneyName,
            attorneyEmail: args.attorneyEmail,
            attorneyPhone: args.attorneyPhone,
            updateDate: args.updateDate,
          });
        } catch {
          result = fallbackCaseUpdate(args);
        }
      } else {
        result = fallbackCaseUpdate(args);
      }

      const emailResult = await emailService.sendEmail({
        to: args.to,
        subject: result.subject,
        html: result.html,
      });

      return { success: emailResult.success, emailId: emailResult.emailId };
    } catch (error) {
      console.error("Failed to send AI case update:", error);
      return { success: false, error: String(error) };
    }
  },
});

// AI-Powered Action: Client Welcome
export const sendAiClientWelcome = action({
  args: {
    to: v.string(),
    clientFirstName: v.string(),
    clientLastName: v.string(),
    matterType: v.string(),
    matterTitle: v.optional(v.string()),
    matterNumber: v.optional(v.string()),
    assignedAttorneyName: v.optional(v.string()),
    assignedAttorneyEmail: v.optional(v.string()),
    assignedAttorneyPhone: v.optional(v.string()),
    userId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const enabled = await shouldSendNotification(ctx, args.userId ?? null, "clientWelcome");
    if (!enabled) return { success: true, skipped: true, reason: "Notifications disabled" };

    const useAi = await shouldUseAi(ctx, args.userId ?? null);

    try {
      let result: { subject: string; html: string };

      if (useAi) {
        try {
          result = await ctx.runAction(api.email.aiNotificationTemplates.generateClientWelcome, {
            clientFirstName: args.clientFirstName,
            clientLastName: args.clientLastName,
            clientEmail: args.to,
            matterType: args.matterType,
            matterTitle: args.matterTitle,
            matterNumber: args.matterNumber,
            assignedAttorneyName: args.assignedAttorneyName,
            assignedAttorneyEmail: args.assignedAttorneyEmail,
            assignedAttorneyPhone: args.assignedAttorneyPhone,
          });
        } catch {
          result = fallbackClientWelcome(args);
        }
      } else {
        result = fallbackClientWelcome(args);
      }

      const emailResult = await emailService.sendEmail({
        to: args.to,
        subject: result.subject,
        html: result.html,
      });

      return { success: emailResult.success, emailId: emailResult.emailId };
    } catch (error) {
      console.error("Failed to send AI welcome email:", error);
      return { success: false, error: String(error) };
    }
  },
});

// AI-Powered Action: Weekly Digest
export const sendAiWeeklyDigest = action({
  args: {
    to: v.string(),
    recipientName: v.string(),
    weekStart: v.string(),
    weekEnd: v.string(),
    upcomingAppointments: v.string(),
    overdueTasks: v.string(),
    upcomingTasks: v.string(),
    pendingInvoices: v.string(),
    overdueInvoices: v.string(),
    recentCaseUpdates: v.string(),
    newClients: v.string(),
    totalRevenue: v.optional(v.string()),
    outstandingBalance: v.optional(v.string()),
    userId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const enabled = await shouldSendNotification(ctx, args.userId ?? null, "weeklyDigest");
    if (!enabled) return { success: true, skipped: true, reason: "Notifications disabled" };

    const useAi = await shouldUseAi(ctx, args.userId ?? null);

    try {
      let result: { subject: string; html: string };

      if (useAi) {
        try {
          result = await ctx.runAction(api.email.aiNotificationTemplates.generateWeeklyDigest, {
            recipientName: args.recipientName,
            recipientEmail: args.to,
            weekStart: args.weekStart,
            weekEnd: args.weekEnd,
            upcomingAppointments: args.upcomingAppointments,
            overdueTasks: args.overdueTasks,
            upcomingTasks: args.upcomingTasks,
            pendingInvoices: args.pendingInvoices,
            overdueInvoices: args.overdueInvoices,
            recentCaseUpdates: args.recentCaseUpdates,
            newClients: args.newClients,
            totalRevenue: args.totalRevenue,
            outstandingBalance: args.outstandingBalance,
          });
        } catch {
          result = fallbackWeeklyDigest(args);
        }
      } else {
        result = fallbackWeeklyDigest(args);
      }

      const emailResult = await emailService.sendEmail({
        to: args.to,
        subject: result.subject,
        html: result.html,
      });

      return { success: emailResult.success, emailId: emailResult.emailId };
    } catch (error) {
      console.error("Failed to send AI weekly digest:", error);
      return { success: false, error: String(error) };
    }
  },
});
