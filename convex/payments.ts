import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { api, internal } from "./_generated/api";
import { requireStaff, requireActiveStaff, getAuthUserId } from "./auth";
import { canAccessUser } from "./lib/firmScope";
import { auditServerEvent } from "./lib/serverAudit";
import { emailConfig } from "./email/config";

export const list = query({
    args: {},
    handler: async (ctx) => {
        await requireStaff(ctx);
        const userId = await getAuthUserId(ctx);
        return await ctx.db
            .query("payments")
            .withIndex("by_user", (q) => q.eq("userId", userId!))
            .order("desc")
            .collect();
    },
});

export const recordPayment = mutation({
    args: {
        invoiceId: v.optional(v.id("invoices")),
        clientId: v.id("clients"),
        amount: v.number(),
        method: v.string(),
        reference: v.optional(v.string()),
        sendReceipt: v.optional(v.boolean()),
    },
    handler: async (ctx, args) => {
        await requireActiveStaff(ctx);
        // requireActiveStaff guarantees an authenticated staff identity —
        // no "system" fallback: unattributed money movement must fail loudly.
        const userId = await getAuthUserId(ctx);
        if (!userId) throw new Error("Unauthorized");

        // Ownership guard: only record payments against invoices in your firm.
        if (args.invoiceId) {
            const invoice = await ctx.db.get(args.invoiceId);
            if (!invoice) {
                throw new Error("Invoice not found");
            }
            if (!(await canAccessUser(ctx, userId, invoice.userId))) {
                throw new Error("Not authorized to record a payment on this invoice");
            }
        }

        // Ownership guard: client must belong to the caller's firm.
        const client = await ctx.db.get(args.clientId);
        if (!client) {
            throw new Error("Client not found");
        }
        if (!(await canAccessUser(ctx, userId, client.userId))) {
            throw new Error("Not authorized to record a payment for this client");
        }

        const paymentId = await ctx.db.insert("payments", {
            userId,
            invoiceId: args.invoiceId,
            clientId: args.clientId,
            amount: args.amount,
            method: args.method,
            reference: args.reference,
            paymentDate: Date.now(),
            receiptSent: false,
        });

        // Calculate remaining balance
        let remainingBalance = 0;

        // If linked to invoice, update invoice status and calculate balance
        if (args.invoiceId) {
            const invoice = await ctx.db.get(args.invoiceId);
            if (invoice) {
                // Get all payments for this invoice
                const allPayments = await ctx.db
                    .query("payments")
                    .filter((q) => q.eq(q.field("invoiceId"), args.invoiceId))
                    .collect();

                const totalPaid = allPayments.reduce((sum, p) => sum + p.amount, 0);
                remainingBalance = invoice.total - totalPaid;

                // If fully paid, mark invoice as paid
                if (remainingBalance <= 0) {
                    await ctx.db.patch(args.invoiceId, {
                        status: "paid",
                        paidDate: Date.now(),
                        paymentMethod: args.method
                    });
                    remainingBalance = 0;
                } else {
                    // Partially paid - update status so totals reflect the payment
                    await ctx.db.patch(args.invoiceId, {
                        status: "partially_paid",
                        paymentMethod: args.method
                    });
                }
            }
        }

        // Auto-send receipt if requested (default true)
        const shouldSendReceipt = args.sendReceipt !== false;
        if (shouldSendReceipt) {
            // Schedule receipt email
            await ctx.scheduler.runAfter(0, api.payments.sendPaymentReceipt, {
                paymentId,
            });
        }

        await auditServerEvent(ctx, {
            userId,
            activityType: "data_create",
            entityType: "payment",
            entityId: paymentId,
            entityName: `KES ${args.amount.toLocaleString()}`,
            action: "recordPayment",
            metadata: { invoiceId: args.invoiceId, clientId: args.clientId, method: args.method },
        });

        return paymentId;
    },
});

/**
 * Send payment receipt via Zapier webhook (triggers Gmail)
 */
export const getReceiptEmailDraft = query({
  args: { paymentId: v.id("payments") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const payment = await ctx.db.get(args.paymentId);
    if (!payment) throw new Error("Payment not found");

    const client = await ctx.db.get(payment.clientId);
    if (!client || !client.email) throw new Error("Client email not found");

    const paymentDate = new Date(payment.paymentDate).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    const subject = `Payment Receipt - ${paymentDate}`;

    const html = `
      <p>Hello ${client.firstName || client.name || "Client"},</p>
      <p>Thank you for your payment. Here are your receipt details:</p>
      <ul>
        <li><strong>Amount:</strong> KES ${payment.amount.toLocaleString()}</li>
        <li><strong>Date:</strong> ${paymentDate}</li>
        <li><strong>Method:</strong> ${payment.method}</li>
        ${payment.reference ? `<li><strong>Reference:</strong> ${payment.reference}</li>` : ""}
      </ul>
      <p>Regards,<br/>LegalFlow Team</p>
    `;

    return { to: client.email, subject, html, clientId: payment.clientId };
  },
});

export const markReceiptSent = mutation({
  args: { paymentId: v.id("payments") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    await ctx.db.patch(args.paymentId, {
      receiptSent: true,
      receiptSentAt: Date.now(),
    });
    return { success: true };
  },
});

export const sendPaymentReceipt = mutation({
    args: {
        paymentId: v.id("payments"),
    },
    handler: async (ctx, args) => {
        await requireStaff(ctx);
        const payment = await ctx.db.get(args.paymentId);
        if (!payment) throw new Error("Payment not found");

        const client = await ctx.db.get(payment.clientId);
        if (!client || !client.email) throw new Error("Client email not found");

        // Get firm settings (scoped to current user)
        const userId = await getAuthUserId(ctx);
        const settings = userId ? await ctx.db
          .query("settings")
          .withIndex("by_user", (q) => q.eq("userId", userId))
          .first() : null;
        const firmName = settings?.firmName || "Your Law Firm";
        const firmEmail = settings?.firmEmail || "billing@lawfirm.com";
        const firmPhone = settings?.firmPhone || "(555) 123-4567";
        const firmAddress = settings?.firmAddress || "[Firm Address]";
        const currency = settings?.currency || "KES";

        // Get invoice details if linked
        let invoice = null;
        let lineItems: any[] = [];
        let invoiceNumber = "N/A";
        let originalAmount = payment.amount;
        let remainingBalance = 0;

        if (payment.invoiceId) {
            invoice = await ctx.db.get(payment.invoiceId);
            if (invoice) {
                invoiceNumber = invoice.invoiceNumber ?? "N/A";
                originalAmount = invoice.total;
                lineItems = invoice.lineItems;

                // Calculate remaining balance
                const allPayments = await ctx.db
                    .query("payments")
                    .filter((q) => q.eq(q.field("invoiceId"), payment.invoiceId))
                    .collect();

                const totalPaid = allPayments.reduce((sum, p) => sum + p.amount, 0);
                remainingBalance = Math.max(0, originalAmount - totalPaid);
            }
        }

        // Generate receipt number
        const receiptNumber = `RCT-${Date.now()}-${payment._id.slice(-6).toUpperCase()}`;

        // Format dates
        const paymentDate = new Date(payment.paymentDate).toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
        });

        // Get client first name
        const clientFirstName = client.firstName || client.name.split(" ")[0];

        // Format payment method
        const paymentMethod = (payment.method ?? "").charAt(0).toUpperCase() + (payment.method ?? "").slice(1).replace('_', ' ');

        // Create links
        const accountDetailsLink = `${process.env.APP_URL || 'http://localhost:8080'}/account`;
        const downloadReceiptLink = `${process.env.APP_URL || 'http://localhost:8080'}/receipts/${payment._id}/download`;

        // Send receipt email via Resend
        const receiptHtml = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Payment Receipt</title></head>
<body style="margin:0;padding:0;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;background-color:#f5f5f5;">
  <table role="presentation" style="width:100%;border-collapse:collapse;">
    <tr><td align="center" style="padding:40px 0;">
      <table role="presentation" style="width:600px;max-width:100%;border-collapse:collapse;background-color:#ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.1);">
        <tr>
          <td style="background:linear-gradient(135deg,#059669 0%,#10b981 100%);padding:40px;text-align:center;">
            <h1 style="margin:0;color:#ffffff;font-size:28px;font-weight:600;">Payment Receipt</h1>
            <p style="margin:10px 0 0 0;color:#ffffff;font-size:16px;opacity:0.95;">${firmName}</p>
          </td>
        </tr>
        <tr>
          <td style="padding:40px;">
            <p style="margin:0 0 20px 0;font-size:16px;color:#374151;">Dear ${clientFirstName},</p>
            <p style="margin:0 0 20px 0;color:#374151;">Thank you for your payment. Here are your receipt details:</p>
            <div style="background-color:#f0fdf4;border:2px solid #059669;border-radius:8px;padding:24px;margin-bottom:30px;">
              <h2 style="margin:0 0 20px 0;color:#111827;font-size:20px;font-weight:600;">Receipt Details</h2>
              <table style="width:100%;border-collapse:collapse;">
                <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Receipt Number:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${receiptNumber}</td></tr>
                <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Payment Date:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${paymentDate}</td></tr>
                <tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Payment Method:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${paymentMethod}</td></tr>
                ${payment.reference ? `<tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Reference:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${payment.reference}</td></tr>` : ""}
                ${invoiceNumber !== "N/A" ? `<tr><td style="padding:8px 0;color:#6b7280;font-size:14px;">Invoice Number:</td><td style="padding:8px 0;color:#111827;font-size:14px;font-weight:600;text-align:right;">${invoiceNumber}</td></tr>` : ""}
                <tr><td colspan="2" style="padding:16px 0 8px 0;border-top:2px solid #059669;">
                  <div style="display:flex;justify-content:space-between;align-items:center;">
                    <span style="color:#111827;font-size:18px;font-weight:700;">Amount Paid:</span>
                    <span style="color:#059669;font-size:24px;font-weight:700;">${new Intl.NumberFormat("en-US", { style: "currency", currency }).format(payment.amount)}</span>
                  </div>
                </td></tr>
                ${remainingBalance > 0 ? `<tr><td colspan="2" style="padding:8px 0;color:#dc2626;font-size:14px;">
                  <strong>Remaining Balance:</strong> ${new Intl.NumberFormat("en-US", { style: "currency", currency }).format(remainingBalance)}
                </td></tr>` : ""}
              </table>
            </div>
            ${lineItems.length > 0 ? `
            <h3 style="margin:0 0 16px 0;color:#111827;font-size:18px;font-weight:600;">Services Paid For</h3>
            <table style="width:100%;border-collapse:collapse;margin-bottom:30px;border:1px solid #e5e7eb;">
              <thead><tr style="background-color:#f3f4f6;">
                <th style="padding:12px;text-align:left;color:#374151;font-size:14px;font-weight:600;border-bottom:2px solid #e5e7eb;">Description</th>
                <th style="padding:12px;text-align:center;color:#374151;font-size:14px;font-weight:600;border-bottom:2px solid #e5e7eb;">Qty</th>
                <th style="padding:12px;text-align:right;color:#374151;font-size:14px;font-weight:600;border-bottom:2px solid #e5e7eb;">Amount</th>
              </tr></thead>
              <tbody>${lineItems.map((item) => `<tr><td style="padding:12px;border-bottom:1px solid #e5e7eb;">${item.description}</td><td style="padding:12px;border-bottom:1px solid #e5e7eb;text-align:center;">${item.quantity}</td><td style="padding:12px;border-bottom:1px solid #e5e7eb;text-align:right;font-weight:600;">${new Intl.NumberFormat("en-US", { style: "currency", currency }).format(item.amount)}</td></tr>`).join("")}</tbody>
            </table>` : ""}
            <p style="margin:30px 0 0 0;color:#374151;font-size:15px;">Thank you for your business. We appreciate your trust in ${firmName}.</p>
            <p style="margin:20px 0 0 0;color:#374151;font-size:15px;">Best regards,<br><strong>${firmName}</strong></p>
          </td>
        </tr>
        <tr>
          <td style="background-color:#f9fafb;padding:24px;text-align:center;border-top:1px solid #e5e7eb;">
            <p style="margin:0 0 8px 0;color:#6b7280;font-size:13px;">${firmName}</p>
            <p style="margin:0;color:#9ca3af;font-size:12px;">${firmAddress}</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

        await ctx.scheduler.runAfter(0, api.email.aiActions.sendAiPaymentReceipt, {
            to: client.email,
            clientName: clientFirstName,
            amount: payment.amount,
            currency,
            paymentDate,
            paymentMethod,
            reference: payment.reference,
            receiptNumber,
            invoiceNumber: invoiceNumber !== "N/A" ? invoiceNumber : undefined,
            remainingBalance,
            userId: payment.userId || undefined,
        });

        // Mark receipt as sent
        await ctx.db.patch(args.paymentId, {
            receiptSent: true,
            receiptSentAt: Date.now()
        });


        return { success: true, receiptNumber };
    },
});

/**
 * Legacy function - kept for backward compatibility
 * Redirects to sendPaymentReceipt
 */
export const generateReceipt = mutation({
    args: {
        paymentId: v.id("payments"),
    },
    handler: async (ctx, args): Promise<{ success: boolean; receiptNumber: string }> => {
        await requireStaff(ctx);
        // Schedule receipt sending instead of calling runMutation (which is not allowed in mutations)
        await ctx.scheduler.runAfter(0, api.payments.sendPaymentReceipt, {
            paymentId: args.paymentId,
        });
        const receiptNumber = `RCT-${Date.now()}-${args.paymentId.slice(-6).toUpperCase()}`;
        return { success: true, receiptNumber };
    },
});
