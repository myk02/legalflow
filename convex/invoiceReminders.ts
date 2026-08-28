/**
 * Automated Invoice Payment Reminder System
 *
 * Handles automated payment reminders for invoices that are:
 * - Due in 3 days
 * - Overdue
 *
 * Runs daily via cron job to check and send reminders via Resend.
 */

import { internalMutation, internalQuery, query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { api, internal } from "./_generated/api";
import { emailConfig } from "./email/config";
import { requireStaff, getAuthUserId } from "./auth";

/**
 * Query to find invoices needing reminders
 */
export const getInvoicesNeedingReminders = internalQuery({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const threeDaysFromNow = now + 3 * 24 * 60 * 60 * 1000;
    const threeDaysStart = threeDaysFromNow - 12 * 60 * 60 * 1000;
    const threeDaysEnd = threeDaysFromNow + 12 * 60 * 60 * 1000;

    const allInvoices = await ctx.db.query("invoices").collect();

    return allInvoices.filter((invoice) => {
      if (invoice.status === "paid" || invoice.status === "draft") return false;
      const dueDate = invoice.dueDate;
      const isDueInThreeDays = dueDate >= threeDaysStart && dueDate <= threeDaysEnd;
      const isOverdue = dueDate < now;
      return isDueInThreeDays || isOverdue;
    });
  },
});

/**
 * Get all invoices eligible for payment reminders (for dashboard)
 */
export const getRemindableInvoices = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const invoices = await ctx.db
      .query("invoices")
      .withIndex("by_user", (q) => q.eq("userId", userId!))
      .collect();
    const now = Date.now();

    const remindableInvoices = await Promise.all(
      invoices
        .filter((invoice) => invoice.status === "sent" || invoice.status === "overdue")
        .map(async (invoice) => {
          const client = await ctx.db.get(invoice.clientId);

          const lastReminder = await ctx.db
            .query("communicationLog")
            .filter((q) =>
              q.and(
                q.eq(q.field("clientId"), invoice.clientId),
                q.eq(q.field("type"), "payment_reminder"),
                q.eq(q.field("subject"), `Payment Reminder - Invoice #${invoice.invoiceNumber} Due ${new Date(invoice.dueDate).toLocaleDateString()}`)
              )
            )
            .order("desc")
            .first();

          const daysUntilDue = Math.ceil((invoice.dueDate - now) / (1000 * 60 * 60 * 24));
          const daysOverdue = Math.abs(daysUntilDue);

          return {
            ...invoice,
            clientName: client?.name || "Unknown",
            clientEmail: client?.email,
            clientFirstName: client?.firstName || client?.name.split(" ")[0],
            daysUntilDue,
            daysOverdue: daysUntilDue < 0 ? daysOverdue : 0,
            isOverdue: daysUntilDue < 0,
            lastReminderSent: lastReminder?.sentDate,
            reminderCount: lastReminder ? 1 : 0,
          };
        })
    );

    return remindableInvoices.sort((a, b) => {
      if (a.isOverdue && !b.isOverdue) return -1;
      if (!a.isOverdue && b.isOverdue) return 1;
      if (a.isOverdue && b.isOverdue) return b.daysOverdue - a.daysOverdue;
      return a.daysUntilDue - b.daysUntilDue;
    });
  },
});

/**
 * Send automated payment reminders — called by cron job daily
 */
export const sendAutomatedReminders = internalMutation({
  args: {},
  handler: async (ctx): Promise<{ sent: number; skipped: number; total: number; message: string }> => {

    const allSettings = await ctx.db.query("settings").collect();
    const allDisabled = allSettings.length > 0 && allSettings.every(s => s.invoiceReminders === false);
    if (allDisabled) {
      return { sent: 0, skipped: 0, total: 0, message: "Reminders disabled" };
    }

    const invoices: any[] = await ctx.runQuery(internal.invoiceReminders.getInvoicesNeedingReminders as any);

    let sentCount = 0;
    let skippedCount = 0;

    for (const invoice of invoices) {
      try {
        const client = await ctx.db.get(invoice.clientId);
        if (!client || !(client as any).email) {
          skippedCount++;
          continue;
        }

        const lastReminderCheck = await ctx.db
          .query("communicationLog")
          .filter((q) =>
            q.and(
              q.eq(q.field("clientId"), invoice.clientId),
              q.eq(q.field("type"), "payment_reminder"),
              q.eq(q.field("subject"), `Payment Reminder - Invoice #${invoice.invoiceNumber}`)
            )
          )
          .order("desc")
          .first();

        if (lastReminderCheck && Date.now() - lastReminderCheck.sentDate < 24 * 60 * 60 * 1000) {
          skippedCount++;
          continue;
        }

        await ctx.scheduler.runAfter(0, internal.invoiceReminders.sendReminderEmail, {
          invoiceId: invoice._id,
        });

        sentCount++;
      } catch (error) {
        console.error(`Error processing invoice ${invoice.invoiceNumber}:`, error);
        skippedCount++;
      }
    }

    return { sent: sentCount, skipped: skippedCount, total: invoices.length, message: `Sent ${sentCount} reminders, skipped ${skippedCount}` };
  },
});

/**
 * Send individual reminder email via Resend
 */
export const sendReminderEmail = internalMutation({
  args: { invoiceId: v.id("invoices") },
  handler: async (ctx, args) => {
    const invoice = await ctx.db.get(args.invoiceId);
    if (!invoice) throw new Error("Invoice not found");

    const client = await ctx.db.get(invoice.clientId);
    if (!client || !client.email) throw new Error("Client email not found");

    const settings = invoice.userId ? await ctx.db
      .query("settings")
      .withIndex("by_user", (q) => q.eq("userId", invoice.userId!))
      .first() : null;
    const firmName = settings?.firmName || emailConfig.firm.name;
    const firmEmail = settings?.firmEmail || emailConfig.firm.email;
    const firmPhone = settings?.firmPhone || "";
    const currency = settings?.currency || "KES";

    const now = Date.now();
    const daysUntilDue = Math.ceil((invoice.dueDate - now) / (1000 * 60 * 60 * 24));
    const isOverdue = daysUntilDue < 0;
    const daysOverdue = Math.abs(daysUntilDue);

    const clientFirstName = client.firstName || client.name.split(" ")[0];

    const invoiceDate = new Date(invoice.date).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
    const dueDate = new Date(invoice.dueDate).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });

    const formatCurrency = (amount: number) =>
      new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amount);

    const lineItemsHtml = invoice.lineItems
      .map(
        (item) => `
        <tr>
          <td style="padding:12px;border-bottom:1px solid #e5e7eb;text-align:left;">${item.description}</td>
          <td style="padding:12px;border-bottom:1px solid #e5e7eb;text-align:center;">${item.quantity}</td>
          <td style="padding:12px;border-bottom:1px solid #e5e7eb;text-align:right;">${formatCurrency(item.rate)}</td>
          <td style="padding:12px;border-bottom:1px solid #e5e7eb;text-align:right;font-weight:600;">${formatCurrency(item.amount)}</td>
        </tr>`
      )
      .join("");

    const subject = `Payment Reminder - Invoice #${invoice.invoiceNumber} Due ${dueDate}`;
    // Token-gated payment link: the invoice id alone must not grant access.
    let publicToken = invoice.publicToken;
    if (!publicToken) {
      publicToken = await ctx.runMutation(internal.invoices.ensurePublicTokenInternal, {
        invoiceId: invoice._id,
      });
    }
    const paymentLink = `${process.env.APP_URL || "http://localhost:8080"}/billing/invoice/${publicToken}/pay`;

    const emailHtml = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>${subject}</title></head>
<body style="margin:0;padding:0;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;background-color:#f5f5f5;">
  <table role="presentation" style="width:100%;border-collapse:collapse;">
    <tr><td align="center" style="padding:40px 0;">
      <table role="presentation" style="width:600px;max-width:100%;border-collapse:collapse;background-color:#ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.1);">
        <tr>
          <td style="background:linear-gradient(135deg,#667eea 0%,#764ba2 100%);padding:40px;text-align:center;">
            <h1 style="margin:0;color:#ffffff;font-size:28px;font-weight:600;">${isOverdue ? "Payment Overdue" : "Payment Reminder"}</h1>
            <p style="margin:10px 0 0 0;color:#ffffff;font-size:16px;opacity:0.95;">${firmName}</p>
          </td>
        </tr>
        <tr>
          <td style="padding:40px;">
            <p style="margin:0 0 20px 0;font-size:16px;color:#374151;">Dear ${clientFirstName},</p>
            ${isOverdue
              ? `<div style="background-color:#fef2f2;border-left:4px solid #ef4444;padding:16px;margin-bottom:24px;border-radius:4px;">
                   <p style="margin:0;color:#991b1b;font-weight:600;font-size:15px;">This invoice is ${daysOverdue} day${daysOverdue !== 1 ? "s" : ""} overdue</p>
                   <p style="margin:8px 0 0 0;color:#7f1d1d;font-size:14px;">Please submit payment as soon as possible.</p>
                 </div>`
              : `<div style="background-color:#eff6ff;border-left:4px solid #3b82f6;padding:16px;margin-bottom:24px;border-radius:4px;">
                   <p style="margin:0;color:#1e40af;font-weight:600;font-size:15px;">This invoice is due in ${daysUntilDue} day${daysUntilDue !== 1 ? "s" : ""}</p>
                   <p style="margin:8px 0 0 0;color:#1e3a8a;font-size:14px;">Please arrange payment to avoid delays.</p>
                 </div>`
            }
            <div style="background-color:#f9fafb;border:2px solid ${isOverdue ? "#ef4444" : "#3b82f6"};border-radius:8px;padding:24px;margin-bottom:30px;">
              <h2 style="margin:0 0 20px 0;color:#111827;font-size:20px;font-weight:600;">Invoice Summary</h2>
              <table style="width:100%;border-collapse:collapse;">
                <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Invoice Number:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${invoice.invoiceNumber}</td></tr>
                <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Invoice Date:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${invoiceDate}</td></tr>
                <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Due Date:</td><td style="padding:8px 0;color:${isOverdue ? "#dc2626" : "#111827"};font-size:14px;font-weight:600;text-align:right;">${dueDate}</td></tr>
                <tr><td colspan="2" style="padding:16px 0 8px 0;border-top:2px solid ${isOverdue ? "#ef4444" : "#3b82f6"};">
                  <div style="display:flex;justify-content:space-between;align-items:center;">
                    <span style="color:#111827;font-size:18px;font-weight:700;">Amount Due:</span>
                    <span style="color:${isOverdue ? "#dc2626" : "#059669"};font-size:24px;font-weight:700;">${formatCurrency(invoice.total)}</span>
                  </div>
                </td></tr>
              </table>
            </div>
            <h3 style="margin:0 0 16px 0;color:#111827;font-size:18px;font-weight:600;">Services Provided</h3>
            <table style="width:100%;border-collapse:collapse;margin-bottom:30px;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;">
              <thead><tr style="background-color:#f3f4f6;">
                <th style="padding:12px;text-align:left;color:#374151;font-size:14px;font-weight:600;border-bottom:2px solid #e5e7eb;">Description</th>
                <th style="padding:12px;text-align:center;color:#374151;font-size:14px;font-weight:600;border-bottom:2px solid #e5e7eb;">Qty</th>
                <th style="padding:12px;text-align:right;color:#374151;font-size:14px;font-weight:600;border-bottom:2px solid #e5e7eb;">Rate</th>
                <th style="padding:12px;text-align:right;color:#374151;font-size:14px;font-weight:600;border-bottom:2px solid #e5e7eb;">Amount</th>
              </tr></thead>
              <tbody>${lineItemsHtml}
                <tr><td colspan="3" style="padding:12px;text-align:right;font-weight:600;color:#374151;border-bottom:1px solid #e5e7eb;">Subtotal:</td><td style="padding:12px;text-align:right;font-weight:600;color:#374151;border-bottom:1px solid #e5e7eb;">${formatCurrency(invoice.subtotal)}</td></tr>
                ${invoice.tax ? `<tr><td colspan="3" style="padding:12px;text-align:right;font-weight:600;color:#374151;border-bottom:1px solid #e5e7eb;">Tax:</td><td style="padding:12px;text-align:right;font-weight:600;color:#374151;border-bottom:1px solid #e5e7eb;">${formatCurrency(invoice.tax)}</td></tr>` : ""}
                <tr style="background-color:#f9fafb;"><td colspan="3" style="padding:16px 12px;text-align:right;font-weight:700;color:#111827;font-size:16px;border-top:2px solid #3b82f6;">Total:</td><td style="padding:16px 12px;text-align:right;font-weight:700;color:#059669;font-size:18px;border-top:2px solid #3b82f6;">${formatCurrency(invoice.total)}</td></tr>
              </tbody>
            </table>
            <div style="text-align:center;margin:30px 0;">
              <a href="${paymentLink}" style="display:inline-block;background:linear-gradient(135deg,#667eea 0%,#764ba2 100%);color:#ffffff;text-decoration:none;padding:16px 40px;border-radius:8px;font-weight:600;font-size:16px;">Pay Now Online</a>
            </div>
            <div style="background-color:#eff6ff;border-left:4px solid #3b82f6;border-radius:4px;padding:20px;margin:30px 0;">
              <h3 style="margin:0 0 12px 0;color:#1e40af;font-size:16px;font-weight:600;">Questions?</h3>
              <p style="margin:0 0 12px 0;color:#1e40af;font-size:14px;">If you have already paid, please disregard this reminder.</p>
              <ul style="margin:0;padding-left:20px;color:#1e40af;font-size:14px;">
                <li style="margin-bottom:6px;">Email: ${firmEmail}</li>
                ${firmPhone ? `<li>Phone: ${firmPhone}</li>` : ""}
              </ul>
            </div>
            <p style="margin:30px 0 0 0;color:#374151;font-size:15px;">Thank you for your prompt attention. We appreciate your business.</p>
            <p style="margin:20px 0 0 0;color:#374151;font-size:15px;">Best regards,<br><strong>${firmName}</strong></p>
          </td>
        </tr>
        <tr>
          <td style="background-color:#f9fafb;padding:24px;text-align:center;border-top:1px solid #e5e7eb;">
            <p style="margin:0;color:#9ca3af;font-size:12px;">${firmName} — Automated payment reminder</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

    await ctx.scheduler.runAfter(0, api.email.actions.sendEmail, {
      to: client.email,
      subject,
      html: emailHtml,
    });

    await ctx.db.insert("communicationLog", {
      clientId: client._id,
      matterId: invoice.matterId,
      type: "payment_reminder",
      subject,
      content: `Payment reminder sent for invoice ${invoice.invoiceNumber}`,
      sentBy: "system",
      sentTo: client.email,
      sentDate: Date.now(),
      status: "sent",
    });

    return { success: true };
  },
});
