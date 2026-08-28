"use node";

/**
 * Email Actions — Resend-powered email sending
 *
 * All email sends go through the Resend email service.
 * These actions are called from Convex mutations/queries via ctx.runAction().
 */

import { action, internalAction } from "../_generated/server";
import { v } from "convex/values";
import { api, internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { emailService } from "./service";
import { emailConfig } from "./config";

// Type-safe access to communications namespace
const communications = internal["communications" as keyof typeof internal] as any;

const isValidEmail = (email: string) => /.+@.+\..+/.test(email);

/**
 * Generic email send — used by invoices, leads, and other flows.
 */
export const sendEmail = action({
  args: {
    to: v.string(),
    subject: v.string(),
    html: v.string(),
    text: v.optional(v.string()),
  },
  handler: async (_ctx, args) => {
    if (!isValidEmail(args.to)) {
      throw new Error(`Invalid recipient email: ${args.to}`);
    }

    const result = await emailService.sendEmail({
      to: args.to,
      subject: args.subject,
      html: args.html,
      text: args.text,
    });

    if (!result.success) {
      console.error("Failed to send email:", result.message);
      throw new Error(result.message);
    }

    return { success: true, emailId: result.emailId };
  },
});

/**
 * Manual send from the UI (compose + confirm).
 * Logs to communicationLog.
 */
export const manualSendAndLog = action({
  args: {
    to: v.string(),
    subject: v.string(),
    html: v.string(),
    clientId: v.optional(v.id("clients")),
    matterId: v.optional(v.id("matters")),
  },
  // Explicit return type: the generated API graph routes back into this
  // module (e.g. crons calling api.email.actions.sendEmail), and letting TS
  // infer a result that includes runMutation output creates an inference
  // cycle (TS7022/7023) during convex's typecheck.
  handler: async (ctx, args): Promise<{
    success: boolean;
    message: string;
    emailId: string | null;
    communicationLogId: Id<"communicationLog">;
  }> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

    const clerkUserId =
      identity.subject || identity.tokenIdentifier?.split("|")[1] || identity.tokenIdentifier;
    if (!clerkUserId) throw new Error("Unauthorized");

    const to = args.to.trim();
    const subject = args.subject.trim();
    const html = args.html.trim();

    if (!isValidEmail(to)) throw new Error("Invalid recipient email");
    if (!subject) throw new Error("Subject is required");
    if (!html) throw new Error("Email content is required");

    const result = await emailService.sendEmail({
      to,
      subject,
      html,
      replyTo: identity.email || emailConfig.replyTo,
    });

    const status = result.success ? "sent" : "failed";

    const communicationLogId = await ctx.runMutation(api.communications.create, {
      clientId: args.clientId,
      matterId: args.matterId,
      type: "email",
      subject,
      content: html,
      sentBy: identity.email || identity.subject || "unknown",
      sentTo: to,
      automationRuleId: undefined,
    });

    return {
      success: result.success,
      message: result.message,
      emailId: result.emailId ?? null,
      communicationLogId,
    };
  },
});

/**
 * Appointment confirmation email
 */
export const sendAppointmentConfirmation = action({
  args: {
    to: v.string(),
    appointmentDate: v.string(),
    appointmentTime: v.string(),
    clientName: v.optional(v.string()),
    location: v.optional(v.string()),
  },
  handler: async (_ctx, args) => {
    const html = `
      <h1>Appointment Confirmed</h1>
      <p>Hi ${args.clientName || "there"},</p>
      <p>Your appointment has been confirmed.</p>
      <table style="border-collapse:collapse;margin:20px 0;">
        <tr><td style="padding:8px;font-weight:bold;">Date:</td><td style="padding:8px;">${args.appointmentDate}</td></tr>
        <tr><td style="padding:8px;font-weight:bold;">Time:</td><td style="padding:8px;">${args.appointmentTime}</td></tr>
        ${args.location ? `<tr><td style="padding:8px;font-weight:bold;">Location:</td><td style="padding:8px;">${args.location}</td></tr>` : ""}
      </table>
      <p>If you need to reschedule, please contact us at least 24 hours in advance.</p>
      <p>Regards,<br/>${emailConfig.firm.name}</p>
    `;

    const result = await emailService.sendEmail({
      to: args.to,
      subject: `Appointment Confirmed — ${args.appointmentDate} at ${args.appointmentTime}`,
      html,
    });

    return { success: result.success, emailId: result.emailId };
  },
});

/**
 * Appointment reminder email
 */
export const sendAppointmentReminder = action({
  args: {
    to: v.string(),
    appointmentDate: v.string(),
    appointmentTime: v.string(),
    clientName: v.optional(v.string()),
  },
  handler: async (_ctx, args) => {
    const html = `
      <h1>Appointment Reminder</h1>
      <p>Hi ${args.clientName || "there"},</p>
      <p>This is a friendly reminder that you have an appointment tomorrow.</p>
      <p><strong>Date:</strong> ${args.appointmentDate}<br/>
         <strong>Time:</strong> ${args.appointmentTime}</p>
      <p>We look forward to seeing you.</p>
      <p>Regards,<br/>${emailConfig.firm.name}</p>
    `;

    const result = await emailService.sendEmail({
      to: args.to,
      subject: `Reminder: Appointment Tomorrow — ${args.appointmentTime}`,
      html,
    });

    return { success: result.success, emailId: result.emailId };
  },
});

/**
 * Appointment cancellation email
 */
export const sendAppointmentCancellation = action({
  args: {
    to: v.string(),
    appointmentDate: v.string(),
    appointmentTime: v.string(),
    clientName: v.optional(v.string()),
    reason: v.optional(v.string()),
  },
  handler: async (_ctx, args) => {
    const html = `
      <h1>Appointment Cancelled</h1>
      <p>Hi ${args.clientName || "there"},</p>
      <p>Your appointment scheduled for <strong>${args.appointmentDate} at ${args.appointmentTime}</strong> has been cancelled.</p>
      ${args.reason ? `<p><strong>Reason:</strong> ${args.reason}</p>` : ""}
      <p>Please contact us to reschedule at your convenience.</p>
      <p>Regards,<br/>${emailConfig.firm.name}</p>
    `;

    const result = await emailService.sendEmail({
      to: args.to,
      subject: `Appointment Cancelled — ${args.appointmentDate}`,
      html,
    });

    return { success: result.success, emailId: result.emailId };
  },
});

/**
 * Case / matter status update email
 */
export const sendCaseStatusUpdate = action({
  args: {
    to: v.string(),
    caseName: v.string(),
    newStatus: v.string(),
    clientName: v.optional(v.string()),
    updateNotes: v.optional(v.string()),
  },
  handler: async (_ctx, args) => {
    const html = `
      <h1>Case Status Update</h1>
      <p>Hi ${args.clientName || "there"},</p>
      <p>The status of your case <strong>"${args.caseName}"</strong> has been updated.</p>
      <p><strong>New Status:</strong> ${args.newStatus}</p>
      ${args.updateNotes ? `<p><strong>Notes:</strong> ${args.updateNotes}</p>` : ""}
      <p>If you have any questions, please don't hesitate to reach out.</p>
      <p>Regards,<br/>${emailConfig.firm.name}</p>
    `;

    const result = await emailService.sendEmail({
      to: args.to,
      subject: `Case Update: ${args.caseName} — ${args.newStatus}`,
      html,
    });

    return { success: result.success, emailId: result.emailId };
  },
});

/**
 * Milestone notification email
 */
export const sendMilestoneNotification = action({
  args: {
    to: v.string(),
    milestoneName: v.string(),
    caseName: v.optional(v.string()),
    clientName: v.optional(v.string()),
  },
  handler: async (_ctx, args) => {
    const html = `
      <h1>Milestone Reached</h1>
      <p>Hi ${args.clientName || "there"},</p>
      <p>Great news! A milestone has been reached in your case${args.caseName ? ` "${args.caseName}"` : ""}.</p>
      <p><strong>Milestone:</strong> ${args.milestoneName}</p>
      <p>We will keep you updated on further progress.</p>
      <p>Regards,<br/>${emailConfig.firm.name}</p>
    `;

    const result = await emailService.sendEmail({
      to: args.to,
      subject: `Milestone: ${args.milestoneName}`,
      html,
    });

    return { success: result.success, emailId: result.emailId };
  },
});

/**
 * Invoice email
 */
export const sendInvoice = action({
  args: {
    to: v.string(),
    invoiceNumber: v.string(),
    amount: v.number(),
    dueDate: v.optional(v.string()),
    clientName: v.optional(v.string()),
    html: v.optional(v.string()),
  },
  handler: async (_ctx, args) => {
    const html = args.html || `
      <h1>Invoice #${args.invoiceNumber}</h1>
      <p>Hi ${args.clientName || "there"},</p>
      <p>Please find your invoice details below.</p>
      <p><strong>Invoice Number:</strong> ${args.invoiceNumber}<br/>
         <strong>Amount Due:</strong> $${args.amount.toFixed(2)}${args.dueDate ? `<br/><strong>Due Date:</strong> ${args.dueDate}` : ""}</p>
      <p>Please arrange payment by the due date.</p>
      <p>Regards,<br/>${emailConfig.firm.name}</p>
    `;

    const result = await emailService.sendEmail({
      to: args.to,
      subject: `Invoice #${args.invoiceNumber} — $${args.amount.toFixed(2)}`,
      html,
    });

    return { success: result.success, emailId: result.emailId };
  },
});

/**
 * Invoice reminder email
 */
export const sendInvoiceReminder = action({
  args: {
    to: v.string(),
    invoiceNumber: v.string(),
    amount: v.number(),
    dueDate: v.optional(v.string()),
    clientName: v.optional(v.string()),
  },
  handler: async (_ctx, args) => {
    const html = `
      <h1>Payment Reminder</h1>
      <p>Hi ${args.clientName || "there"},</p>
      <p>This is a friendly reminder that invoice <strong>#${args.invoiceNumber}</strong> for <strong>$${args.amount.toFixed(2)}</strong>${args.dueDate ? ` is due on <strong>${args.dueDate}</strong>` : ""}.</p>
      <p>Please arrange payment at your earliest convenience.</p>
      <p>Regards,<br/>${emailConfig.firm.name}</p>
    `;

    const result = await emailService.sendEmail({
      to: args.to,
      subject: `Payment Reminder: Invoice #${args.invoiceNumber}`,
      html,
    });

    return { success: result.success, emailId: result.emailId };
  },
});

/**
 * Payment receipt email
 */
export const sendPaymentReceipt = action({
  args: {
    to: v.string(),
    amount: v.number(),
    paymentDate: v.string(),
    invoiceNumber: v.optional(v.string()),
    clientName: v.optional(v.string()),
  },
  handler: async (_ctx, args) => {
    const html = `
      <h1>Payment Receipt</h1>
      <p>Hi ${args.clientName || "there"},</p>
      <p>Thank you for your payment.</p>
      <p><strong>Amount:</strong> $${args.amount.toFixed(2)}<br/>
         <strong>Date:</strong> ${args.paymentDate}${args.invoiceNumber ? `<br/><strong>Invoice:</strong> #${args.invoiceNumber}` : ""}</p>
      <p>This email serves as your receipt. Please keep it for your records.</p>
      <p>Regards,<br/>${emailConfig.firm.name}</p>
    `;

    const result = await emailService.sendEmail({
      to: args.to,
      subject: `Payment Receipt — $${args.amount.toFixed(2)}`,
      html,
    });

    return { success: result.success, emailId: result.emailId };
  },
});

/**
 * Refund notification email
 */
export const sendRefundNotification = action({
  args: {
    to: v.string(),
    amount: v.number(),
    reason: v.optional(v.string()),
    clientName: v.optional(v.string()),
  },
  handler: async (_ctx, args) => {
    const html = `
      <h1>Refund Processed</h1>
      <p>Hi ${args.clientName || "there"},</p>
      <p>A refund of <strong>$${args.amount.toFixed(2)}</strong> has been processed for your account.</p>
      ${args.reason ? `<p><strong>Reason:</strong> ${args.reason}</p>` : ""}
      <p>The refund should appear in your account within 5-10 business days.</p>
      <p>Regards,<br/>${emailConfig.firm.name}</p>
    `;

    const result = await emailService.sendEmail({
      to: args.to,
      subject: `Refund Processed — $${args.amount.toFixed(2)}`,
      html,
    });

    return { success: result.success, emailId: result.emailId };
  },
});

/**
 * Gmail-specific send (now also uses Resend — kept for API compatibility)
 */
export const sendGmailEmail = internalAction({
  args: {
    to: v.string(),
    subject: v.string(),
    html: v.string(),
  },
  handler: async (_ctx, args) => {
    const result = await emailService.sendEmail({
      to: args.to,
      subject: args.subject,
      html: args.html,
    });

    return { success: result.success, emailId: result.emailId };
  },
});

/**
 * Send client welcome email data (replaces Zapier webhook)
 */
export const sendClientWelcomeEmail = action({
  args: {
    clientFirstName: v.string(),
    clientLastName: v.string(),
    clientEmail: v.string(),
    clientPhone: v.optional(v.string()),
    matterType: v.string(),
    matterNumber: v.optional(v.string()),
    assignedAttorneyName: v.optional(v.string()),
    assignedAttorneyEmail: v.optional(v.string()),
    assignedAttorneyPhone: v.optional(v.string()),
  },
  handler: async (_ctx, args) => {
    const html = `
      <h1>Welcome to ${emailConfig.firm.name}</h1>
      <p>Dear ${args.clientFirstName},</p>
      <p>Thank you for choosing ${emailConfig.firm.name} for your legal needs. We are committed to providing you with excellent representation.</p>
      <h2>Your Matter Details</h2>
      <table style="border-collapse:collapse;margin:20px 0;">
        <tr><td style="padding:8px;font-weight:bold;">Matter Type:</td><td style="padding:8px;">${args.matterType}</td></tr>
        ${args.matterNumber ? `<tr><td style="padding:8px;font-weight:bold;">Matter Number:</td><td style="padding:8px;">${args.matterNumber}</td></tr>` : ""}
        ${args.assignedAttorneyName ? `<tr><td style="padding:8px;font-weight:bold;">Assigned Attorney:</td><td style="padding:8px;">${args.assignedAttorneyName}</td></tr>` : ""}
        ${args.assignedAttorneyEmail ? `<tr><td style="padding:8px;font-weight:bold;">Attorney Email:</td><td style="padding:8px;">${args.assignedAttorneyEmail}</td></tr>` : ""}
        ${args.assignedAttorneyPhone ? `<tr><td style="padding:8px;font-weight:bold;">Attorney Phone:</td><td style="padding:8px;">${args.assignedAttorneyPhone}</td></tr>` : ""}
      </table>
      <p>If you have any questions, please don't hesitate to contact us.</p>
      <p>Regards,<br/>${emailConfig.firm.name}</p>
    `;

    const result = await emailService.sendEmail({
      to: args.clientEmail,
      subject: `Welcome to ${emailConfig.firm.name}`,
      html,
    });

    return { success: result.success, emailId: result.emailId };
  },
});

/**
 * Send rich case update email (replaces Zapier webhook)
 */
export const sendCaseUpdateToClient = action({
  args: {
    clientFirstName: v.string(),
    clientFullName: v.string(),
    clientEmail: v.string(),
    matterNumber: v.string(),
    matterType: v.string(),
    matterTitle: v.string(),
    currentStatus: v.string(),
    updateType: v.union(
      v.literal("status_change"),
      v.literal("new_note"),
      v.literal("milestone"),
    ),
    updateContent: v.string(),
    previousStatus: v.optional(v.string()),
    nextSteps: v.optional(v.string()),
    actionItems: v.optional(v.array(v.string())),
    upcomingDeadlines: v.optional(
      v.array(
        v.object({
          title: v.string(),
          date: v.string(),
          daysUntil: v.number(),
        }),
      ),
    ),
    courtDates: v.optional(
      v.array(
        v.object({
          title: v.string(),
          date: v.string(),
          location: v.string(),
        }),
      ),
    ),
    attorneyName: v.string(),
    attorneyEmail: v.string(),
    attorneyPhone: v.string(),
    matterId: v.string(),
    updateDate: v.string(),
  },
  handler: async (_ctx, args) => {
    const updateTypeLabel =
      args.updateType === "status_change"
        ? "Status Change"
        : args.updateType === "new_note"
          ? "New Note"
          : "Milestone";

    let html = `
      <h1>Case Update: ${updateTypeLabel}</h1>
      <p>Dear ${args.clientFirstName},</p>
      <p>There is an update on your matter <strong>"${args.matterTitle}"</strong> (#${args.matterNumber}).</p>
      <p><strong>Update Type:</strong> ${updateTypeLabel}<br/>
         <strong>Current Status:</strong> ${args.currentStatus}${args.previousStatus ? `<br/><strong>Previous Status:</strong> ${args.previousStatus}` : ""}</p>
      <h2>Update</h2>
      <p>${args.updateContent}</p>
    `;

    if (args.nextSteps) {
      html += `<h2>Next Steps</h2><p>${args.nextSteps}</p>`;
    }

    if (args.actionItems && args.actionItems.length > 0) {
      html += `<h2>Action Items</h2><ul>${args.actionItems.map((item) => `<li>${item}</li>`).join("")}</ul>`;
    }

    if (args.upcomingDeadlines && args.upcomingDeadlines.length > 0) {
      html += `<h2>Upcoming Deadlines</h2><ul>${args.upcomingDeadlines.map((d) => `<li><strong>${d.title}</strong> — ${d.date} (${d.daysUntil} days)</li>`).join("")}</ul>`;
    }

    if (args.courtDates && args.courtDates.length > 0) {
      html += `<h2>Court Dates</h2><ul>${args.courtDates.map((d) => `<li><strong>${d.title}</strong> — ${d.date} at ${d.location}</li>`).join("")}</ul>`;
    }

    html += `
      <h2>Your Attorney</h2>
      <p><strong>${args.attorneyName}</strong><br/>
         ${args.attorneyEmail}<br/>
         ${args.attorneyPhone}</p>
      <p>Regards,<br/>${emailConfig.firm.name}</p>
    `;

    const result = await emailService.sendEmail({
      to: args.clientEmail,
      subject: `${updateTypeLabel}: ${args.matterTitle}`,
      html,
    });

    return { success: result.success, emailId: result.emailId };
  },
});
