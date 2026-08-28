"use node";

/**
 * AI Notification Template Engine
 *
 * Uses OpenRouter (nvidia/nemotron-3-nano-omni) to generate professional,
 * personalized HTML email content on-the-fly for all notification types.
 *
 * Each notification type has a context builder that queries the database
 * for all relevant data, then the AI generates {"subject", "html"}.
 */

import { action, internalAction } from "../_generated/server";
import { v } from "convex/values";
import { api, internal } from "../_generated/api";
import { emailConfig } from "./config";
import { emailService } from "./service";

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const OPENROUTER_MODEL = process.env.OPENROUTER_MODEL || "nvidia/nemotron-3-nano-omni";
const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

type NotificationType =
  | "appointment_confirmation"
  | "appointment_reminder"
  | "appointment_cancellation"
  | "invoice_created"
  | "invoice_overdue"
  | "payment_receipt"
  | "task_upcoming"
  | "task_overdue"
  | "case_update"
  | "client_welcome"
  | "weekly_digest";

type EmailResult = {
  subject: string;
  html: string;
};

async function callOpenRouter(
  systemPrompt: string,
  userPrompt: string
): Promise<EmailResult> {
  if (!OPENROUTER_API_KEY) {
    throw new Error("OPENROUTER_API_KEY is not configured");
  }

  const response = await fetch(OPENROUTER_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${OPENROUTER_API_KEY}`,
      "HTTP-Referer": emailConfig.appUrl,
      "X-Title": "LegalFlow Notifications",
    },
    body: JSON.stringify({
      model: OPENROUTER_MODEL,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.7,
      max_tokens: 4000,
      response_format: { type: "json_object" },
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenRouter API error: ${response.status} ${errorText}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;

  if (!content) {
    throw new Error("No content returned from OpenRouter");
  }

  try {
    const parsed = JSON.parse(content);
    return {
      subject: parsed.subject || "Notification from " + emailConfig.firm.name,
      html: parsed.html || "<p>Notification</p>",
    };
  } catch {
    return {
      subject: "Notification from " + emailConfig.firm.name,
      html: `<p>${content}</p>`,
    };
  }
}

function buildFirmContext() {
  return `Firm Name: ${emailConfig.firm.name}
Firm Address: ${emailConfig.firm.address || "Not provided"}
Firm Phone: ${emailConfig.firm.phone || "Not provided"}
Firm Email: ${emailConfig.firm.email || "Not provided"}
Firm Website: ${emailConfig.firm.website || "Not provided"}
App URL: ${emailConfig.appUrl}`;
}

const SYSTEM_PROMPTS: Record<NotificationType, string> = {
  appointment_confirmation: `You are a professional email generator for a law firm. Create a warm, professional appointment confirmation email. Return ONLY valid JSON with "subject" and "html" keys. The HTML should be a complete, well-styled email with inline CSS. Include firm branding, appointment details, and a polite tone.`,

  appointment_reminder: `You are a professional email generator for a law firm. Create a friendly appointment reminder email. Return ONLY valid JSON with "subject" and "html" keys. The HTML should be a complete, well-styled email with inline CSS. Emphasize the upcoming appointment time and include any preparation instructions if relevant.`,

  appointment_cancellation: `You are a professional email generator for a law firm. Create a professional appointment cancellation email. Return ONLY valid JSON with "subject" and "html" keys. The HTML should be a complete, well-styled email with inline CSS. Be apologetic if the firm cancelled, or neutral if the client cancelled. Include rescheduling instructions.`,

  invoice_created: `You are a professional email generator for a law firm. Create a professional invoice delivery email. Return ONLY valid JSON with "subject" and "html" keys. The HTML should be a complete, well-styled email with inline CSS. Include invoice details, line items summary, payment instructions, and due date. Maintain a professional billing tone.`,

  invoice_overdue: `You are a professional email generator for a law firm. Create a firm but polite overdue invoice reminder email. Return ONLY valid JSON with "subject" and "html" keys. The HTML should be a complete, well-styled email with inline CSS. Be professional and courteous, not aggressive. Include the overdue amount, days overdue, and payment instructions.`,

  payment_receipt: `You are a professional email generator for a law firm. Create a professional payment receipt email. Return ONLY valid JSON with "subject" and "html" keys. The HTML should be a complete, well-styled email with inline CSS. Include payment details, receipt number, amount paid, and a thank-you message.`,

  task_upcoming: `You are a professional email generator for a law firm. Create a task reminder email for internal staff. Return ONLY valid JSON with "subject" and "html" keys. The HTML should be a complete, well-styled email with inline CSS. Include task details, due date, priority, and related matter information.`,

  task_overdue: `You are a professional email generator for a law firm. Create an overdue task reminder email for internal staff. Return ONLY valid JSON with "subject" and "html" keys. The HTML should be a complete, well-styled email with inline CSS. Be professional and action-oriented. Include task details, original due date, days overdue, and related matter information.`,

  case_update: `You are a professional email generator for a law firm. Create a professional case/matter status update email for a client. Return ONLY valid JSON with "subject" and "html" keys. The HTML should be a complete, well-styled email with inline CSS. Include matter details, status change, update description, next steps, and attorney contact information.`,

  client_welcome: `You are a professional email generator for a law firm. Create a warm, professional welcome email for a new client. Return ONLY valid JSON with "subject" and "html" keys. The HTML should be a complete, well-styled email with inline CSS. Express gratitude, introduce the firm, include matter details and assigned attorney information, and set expectations.`,

  weekly_digest: `You are a professional email generator for a law firm. Create a comprehensive weekly digest email for internal staff. Return ONLY valid JSON with "subject" and "html" keys. The HTML should be a complete, well-styled email with inline CSS. Include a summary of the week's activities: upcoming appointments, overdue tasks, pending invoices, case updates, and key metrics.`,
};

export const generateAppointmentConfirmation = action({
  args: {
    clientName: v.string(),
    clientEmail: v.string(),
    appointmentTitle: v.string(),
    appointmentDate: v.string(),
    appointmentTime: v.string(),
    location: v.optional(v.string()),
    videoConferenceLink: v.optional(v.string()),
    notes: v.optional(v.string()),
    matterTitle: v.optional(v.string()),
    matterType: v.optional(v.string()),
  },
  handler: async (_ctx, args) => {
    const context = `
Client Name: ${args.clientName}
Client Email: ${args.clientEmail}
Appointment: ${args.appointmentTitle}
Date: ${args.appointmentDate}
Time: ${args.appointmentTime}
${args.location ? `Location: ${args.location}` : ""}
${args.videoConferenceLink ? `Video Conference Link: ${args.videoConferenceLink}` : ""}
${args.notes ? `Notes: ${args.notes}` : ""}
${args.matterTitle ? `Related Matter: ${args.matterTitle}` : ""}
${args.matterType ? `Matter Type: ${args.matterType}` : ""}
Firm: ${buildFirmContext()}
`;

    return await callOpenRouter(SYSTEM_PROMPTS.appointment_confirmation, context);
  },
});

export const generateAppointmentReminder = action({
  args: {
    clientName: v.string(),
    clientEmail: v.string(),
    appointmentTitle: v.string(),
    appointmentDate: v.string(),
    appointmentTime: v.string(),
    location: v.optional(v.string()),
    videoConferenceLink: v.optional(v.string()),
    notes: v.optional(v.string()),
    matterTitle: v.optional(v.string()),
  },
  handler: async (_ctx, args) => {
    const context = `
Client Name: ${args.clientName}
Client Email: ${args.clientEmail}
Appointment: ${args.appointmentTitle}
Date: ${args.appointmentDate}
Time: ${args.appointmentTime}
${args.location ? `Location: ${args.location}` : ""}
${args.videoConferenceLink ? `Video Conference Link: ${args.videoConferenceLink}` : ""}
${args.notes ? `Notes: ${args.notes}` : ""}
${args.matterTitle ? `Related Matter: ${args.matterTitle}` : ""}
Firm: ${buildFirmContext()}
`;

    return await callOpenRouter(SYSTEM_PROMPTS.appointment_reminder, context);
  },
});

export const generateAppointmentCancellation = action({
  args: {
    clientName: v.string(),
    clientEmail: v.string(),
    appointmentTitle: v.string(),
    appointmentDate: v.string(),
    appointmentTime: v.string(),
    reason: v.optional(v.string()),
    matterTitle: v.optional(v.string()),
  },
  handler: async (_ctx, args) => {
    const context = `
Client Name: ${args.clientName}
Client Email: ${args.clientEmail}
Appointment: ${args.appointmentTitle}
Date: ${args.appointmentDate}
Time: ${args.appointmentTime}
${args.reason ? `Reason for Cancellation: ${args.reason}` : ""}
${args.matterTitle ? `Related Matter: ${args.matterTitle}` : ""}
Firm: ${buildFirmContext()}
`;

    return await callOpenRouter(SYSTEM_PROMPTS.appointment_cancellation, context);
  },
});

export const generateInvoiceCreated = action({
  args: {
    clientName: v.string(),
    clientEmail: v.string(),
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
  },
  handler: async (_ctx, args) => {
    const lineItemsStr = args.lineItems
      .map((item) => `${item.description || "Service"} x${item.quantity} @ ${args.currency} ${item.rate} = ${args.currency} ${item.amount}`)
      .join("\n");

    const context = `
Client Name: ${args.clientName}
Client Email: ${args.clientEmail}
Invoice Number: ${args.invoiceNumber}
Invoice Date: ${args.invoiceDate}
Due Date: ${args.dueDate}
Subtotal: ${args.currency} ${args.subtotal}
${args.tax ? `Tax: ${args.currency} ${args.tax}` : ""}
Total: ${args.currency} ${args.total}
Line Items:
${lineItemsStr}
${args.matterTitle ? `Related Matter: ${args.matterTitle}` : ""}
${args.paymentMethods ? `Payment Methods: ${args.paymentMethods}` : ""}
Firm: ${buildFirmContext()}
`;

    return await callOpenRouter(SYSTEM_PROMPTS.invoice_created, context);
  },
});

export const generateInvoiceOverdue = action({
  args: {
    clientName: v.string(),
    clientEmail: v.string(),
    invoiceNumber: v.string(),
    invoiceDate: v.string(),
    dueDate: v.string(),
    total: v.number(),
    currency: v.string(),
    daysOverdue: v.number(),
    matterTitle: v.optional(v.string()),
  },
  handler: async (_ctx, args) => {
    const context = `
Client Name: ${args.clientName}
Client Email: ${args.clientEmail}
Invoice Number: ${args.invoiceNumber}
Invoice Date: ${args.invoiceDate}
Due Date: ${args.dueDate}
Amount Due: ${args.currency} ${args.total}
Days Overdue: ${args.daysOverdue}
${args.matterTitle ? `Related Matter: ${args.matterTitle}` : ""}
Firm: ${buildFirmContext()}
`;

    return await callOpenRouter(SYSTEM_PROMPTS.invoice_overdue, context);
  },
});

export const generatePaymentReceipt = action({
  args: {
    clientName: v.string(),
    clientEmail: v.string(),
    amount: v.number(),
    currency: v.string(),
    paymentDate: v.string(),
    paymentMethod: v.string(),
    reference: v.optional(v.string()),
    receiptNumber: v.string(),
    invoiceNumber: v.optional(v.string()),
    remainingBalance: v.optional(v.number()),
  },
  handler: async (_ctx, args) => {
    const context = `
Client Name: ${args.clientName}
Client Email: ${args.clientEmail}
Receipt Number: ${args.receiptNumber}
Amount Paid: ${args.currency} ${args.amount}
Payment Date: ${args.paymentDate}
Payment Method: ${args.paymentMethod}
${args.reference ? `Reference: ${args.reference}` : ""}
${args.invoiceNumber ? `Invoice Number: ${args.invoiceNumber}` : ""}
${args.remainingBalance !== undefined ? `Remaining Balance: ${args.currency} ${args.remainingBalance}` : ""}
Firm: ${buildFirmContext()}
`;

    return await callOpenRouter(SYSTEM_PROMPTS.payment_receipt, context);
  },
});

export const generateTaskUpcoming = action({
  args: {
    assigneeName: v.string(),
    assigneeEmail: v.string(),
    taskTitle: v.string(),
    taskDescription: v.optional(v.string()),
    dueDate: v.string(),
    priority: v.string(),
    matterTitle: v.optional(v.string()),
    clientName: v.optional(v.string()),
  },
  handler: async (_ctx, args) => {
    const context = `
Assignee: ${args.assigneeName}
Assignee Email: ${args.assigneeEmail}
Task: ${args.taskTitle}
${args.taskDescription ? `Description: ${args.taskDescription}` : ""}
Due Date: ${args.dueDate}
Priority: ${args.priority}
${args.matterTitle ? `Related Matter: ${args.matterTitle}` : ""}
${args.clientName ? `Client: ${args.clientName}` : ""}
Firm: ${buildFirmContext()}
`;

    return await callOpenRouter(SYSTEM_PROMPTS.task_upcoming, context);
  },
});

export const generateTaskOverdue = action({
  args: {
    assigneeName: v.string(),
    assigneeEmail: v.string(),
    taskTitle: v.string(),
    taskDescription: v.optional(v.string()),
    dueDate: v.string(),
    daysOverdue: v.number(),
    priority: v.string(),
    matterTitle: v.optional(v.string()),
    clientName: v.optional(v.string()),
  },
  handler: async (_ctx, args) => {
    const context = `
Assignee: ${args.assigneeName}
Assignee Email: ${args.assigneeEmail}
Task: ${args.taskTitle}
${args.taskDescription ? `Description: ${args.taskDescription}` : ""}
Original Due Date: ${args.dueDate}
Days Overdue: ${args.daysOverdue}
Priority: ${args.priority}
${args.matterTitle ? `Related Matter: ${args.matterTitle}` : ""}
${args.clientName ? `Client: ${args.clientName}` : ""}
Firm: ${buildFirmContext()}
`;

    return await callOpenRouter(SYSTEM_PROMPTS.task_overdue, context);
  },
});

export const generateCaseUpdate = action({
  args: {
    clientName: v.string(),
    clientEmail: v.string(),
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
  },
  handler: async (_ctx, args) => {
    const actionItemsStr = args.actionItems
      ? args.actionItems.map((item) => `- ${item}`).join("\n")
      : "None";

    const context = `
Client Name: ${args.clientName}
Client Email: ${args.clientEmail}
Matter: ${args.matterTitle}
Matter Number: ${args.matterNumber}
Matter Type: ${args.matterType}
Current Status: ${args.currentStatus}
${args.previousStatus ? `Previous Status: ${args.previousStatus}` : ""}
Update Description: ${args.updateDescription}
${args.nextSteps ? `Next Steps: ${args.nextSteps}` : ""}
Action Items:
${actionItemsStr}
Attorney: ${args.attorneyName}
Attorney Email: ${args.attorneyEmail}
Attorney Phone: ${args.attorneyPhone}
Update Date: ${args.updateDate}
Firm: ${buildFirmContext()}
`;

    return await callOpenRouter(SYSTEM_PROMPTS.case_update, context);
  },
});

export const generateClientWelcome = action({
  args: {
    clientFirstName: v.string(),
    clientLastName: v.string(),
    clientEmail: v.string(),
    clientPhone: v.optional(v.string()),
    matterType: v.string(),
    matterTitle: v.optional(v.string()),
    matterNumber: v.optional(v.string()),
    assignedAttorneyName: v.optional(v.string()),
    assignedAttorneyEmail: v.optional(v.string()),
    assignedAttorneyPhone: v.optional(v.string()),
  },
  handler: async (_ctx, args) => {
    const context = `
Client First Name: ${args.clientFirstName}
Client Last Name: ${args.clientLastName}
Client Email: ${args.clientEmail}
${args.clientPhone ? `Client Phone: ${args.clientPhone}` : ""}
Matter Type: ${args.matterType}
${args.matterTitle ? `Matter Title: ${args.matterTitle}` : ""}
${args.matterNumber ? `Matter Number: ${args.matterNumber}` : ""}
${args.assignedAttorneyName ? `Assigned Attorney: ${args.assignedAttorneyName}` : ""}
${args.assignedAttorneyEmail ? `Attorney Email: ${args.assignedAttorneyEmail}` : ""}
${args.assignedAttorneyPhone ? `Attorney Phone: ${args.assignedAttorneyPhone}` : ""}
Firm: ${buildFirmContext()}
`;

    return await callOpenRouter(SYSTEM_PROMPTS.client_welcome, context);
  },
});

export const generateWeeklyDigest = action({
  args: {
    recipientName: v.string(),
    recipientEmail: v.string(),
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
  },
  handler: async (_ctx, args) => {
    const context = `
Recipient: ${args.recipientName}
Recipient Email: ${args.recipientEmail}
Week: ${args.weekStart} to ${args.weekEnd}

UPCOMING APPOINTMENTS:
${args.upcomingAppointments || "None"}

OVERDUE TASKS:
${args.overdueTasks || "None"}

UPCOMING TASKS:
${args.upcomingTasks || "None"}

PENDING INVOICES:
${args.pendingInvoices || "None"}

OVERDUE INVOICES:
${args.overdueInvoices || "None"}

RECENT CASE UPDATES:
${args.recentCaseUpdates || "None"}

NEW CLIENTS:
${args.newClients || "None"}

${args.totalRevenue ? `Total Revenue This Week: ${args.totalRevenue}` : ""}
${args.outstandingBalance ? `Outstanding Balance: ${args.outstandingBalance}` : ""}

Firm: ${buildFirmContext()}
`;

    return await callOpenRouter(SYSTEM_PROMPTS.weekly_digest, context);
  },
});

export const sendAiNotification = internalAction({
  args: {
    notificationType: v.union(
      v.literal("appointment_confirmation"),
      v.literal("appointment_reminder"),
      v.literal("appointment_cancellation"),
      v.literal("invoice_created"),
      v.literal("invoice_overdue"),
      v.literal("payment_receipt"),
      v.literal("task_upcoming"),
      v.literal("task_overdue"),
      v.literal("case_update"),
      v.literal("client_welcome"),
      v.literal("weekly_digest")
    ),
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
