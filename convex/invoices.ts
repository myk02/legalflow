import { v } from "convex/values";
import { mutation, query, internalMutation } from "./_generated/server";
import { requireStaff, requireActiveStaff, getAuthUserId } from "./auth";
import { api, internal } from "./_generated/api";
import { canAccessUser, assertFirmWriter, getFirmUserIds } from "./lib/firmScope";
import { auditServerEvent } from "./lib/serverAudit";

/** Fetch invoices across every user in the caller's firm. */
async function collectFirmInvoices(ctx: any, userId: string) {
  const ids = await getFirmUserIds(ctx, userId);
  const all = [];
  for (const uid of ids) {
    all.push(
      ...(await ctx.db
        .query("invoices")
        .withIndex("by_user", (q: any) => q.eq("userId", uid))
        .collect())
    );
  }
  return all;
}

function generateInvoiceToken(): string {
  const random =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().replace(/-/g, "")
      : `${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
  return `inv_${random}`;
}

// Public, minimal invoice view for the client-facing pay page linked from
// reminder emails. Access requires the invoice's random publicToken — raw
// document ids grant nothing. Returns only what a client needs.
export const getPublicPaymentInfoByToken = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    if (!args.token || args.token.length < 16) return null;
    const invoice = await ctx.db
      .query("invoices")
      .withIndex("by_public_token", (q) => q.eq("publicToken", args.token))
      .first();
    if (!invoice) return null;

    const client = await ctx.db.get(invoice.clientId);
    const settings = invoice.userId
      ? await ctx.db
          .query("settings")
          .withIndex("by_user", (q) => q.eq("userId", invoice.userId!))
          .first()
      : null;

    return {
      invoiceNumber: invoice.invoiceNumber,
      description: invoice.lineItems?.[0]?.description ?? invoice.notes,
      amount: invoice.amount ?? invoice.total,
      currency: settings?.currency || "KES",
      dueDate: invoice.dueDate,
      status: invoice.status,
      paidDate: invoice.paidDate,
      clientName: client?.firstName || client?.name,
      firmName: settings?.firmName,
      firmEmail: settings?.firmEmail,
      firmPhone: settings?.firmPhone,
      bankName: settings?.bankName,
      bankAccountName: settings?.bankAccountName,
      bankAccountNumber: settings?.bankAccountNumber,
      bankRoutingNumber: settings?.bankRoutingNumber,
    };
  },
});

/**
 * Get or create the public token for an invoice you own. Used by staff
 * "copy payment link" actions and by reminder senders before building links.
 */
export const ensurePublicToken = mutation({
  args: { invoiceId: v.id("invoices") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const invoice = await ctx.db.get(args.invoiceId);
    if (!invoice || !(await canAccessUser(ctx, userId, invoice.userId))) {
      throw new Error("Not authorized to access this invoice");
    }
    if (invoice.publicToken) return invoice.publicToken;
    const token = generateInvoiceToken();
    await ctx.db.patch(args.invoiceId, { publicToken: token });
    return token;
  },
});

/** Internal variant used by cron-based reminder senders. */
export const ensurePublicTokenInternal = internalMutation({
  args: { invoiceId: v.id("invoices") },
  handler: async (ctx, args) => {
    const invoice = await ctx.db.get(args.invoiceId);
    if (!invoice) throw new Error("Invoice not found");
    if (invoice.publicToken) return invoice.publicToken;
    const token = generateInvoiceToken();
    await ctx.db.patch(args.invoiceId, { publicToken: token });
    return token;
  },
});

export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    return await collectFirmInvoices(ctx, userId!);
  },
});

export const getById = query({
  args: { id: v.id("invoices") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const invoice = await ctx.db.get(args.id);
    if (!invoice || !(await canAccessUser(ctx, userId, invoice.userId))) {
      return null;
    }
    return invoice;
  },
});

export const create = mutation({
  args: {
    clientId: v.id("clients"),
    matterId: v.optional(v.id("matters")),
    invoiceNumber: v.string(),
    date: v.number(),
    dueDate: v.number(),
    lineItems: v.array(v.object({
      description: v.string(),
      quantity: v.number(),
      rate: v.number(),
      amount: v.number(),
    })),
    subtotal: v.number(),
    tax: v.optional(v.number()),
    total: v.number(),
    paymentMethodIds: v.optional(v.array(v.id("paymentMethods"))),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const invoiceId = await ctx.db.insert("invoices", {
      ...args,
      userId: userId!,
      issueDate: args.date,
      status: "draft",
      paymentMethod: undefined,
      paidDate: undefined,
      publicToken: generateInvoiceToken(),
    });
    return invoiceId;
  },
});

export const updateStatus = mutation({
  args: {
    id: v.id("invoices"),
    status: v.string(),
    paidDate: v.optional(v.number()),
    paymentMethod: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    await assertFirmWriter(ctx, userId!);
    const { id, ...updates } = args;
    const invoice = await ctx.db.get(id);
    if (!invoice || !(await canAccessUser(ctx, userId, invoice.userId))) {
      throw new Error("Not authorized to update this invoice");
    }
    await ctx.db.patch(id, updates);
    return id;
  },
});

export const updatePaymentMethods = mutation({
  args: {
    id: v.id("invoices"),
    paymentMethodIds: v.array(v.id("paymentMethods")),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    await assertFirmWriter(ctx, userId!);
    const invoice = await ctx.db.get(args.id);
    if (!invoice || !(await canAccessUser(ctx, userId, invoice.userId))) {
      throw new Error("Not authorized to update this invoice");
    }
    await ctx.db.patch(args.id, { paymentMethodIds: args.paymentMethodIds });
    return { success: true };
  },
});

export const listByClient = query({
  args: { clientId: v.id("clients") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const invoices = await collectFirmInvoices(ctx, userId!);
    return invoices.filter((invoice) => invoice.clientId === args.clientId);
  },
});

export const listByMatter = query({
  args: { matterId: v.id("matters") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const invoices = await collectFirmInvoices(ctx, userId!);
    return invoices.filter((invoice) => invoice.matterId === args.matterId);
  },
});

export const getOutstanding = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const invoices = await collectFirmInvoices(ctx, userId!);
    return invoices.filter(
      (invoice) => invoice.status === "sent" || invoice.status === "overdue"
    );
  },
});

export const getTotals = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const invoices = await collectFirmInvoices(ctx, userId!);

    const now = Date.now();
    let draftTotal = 0, draftCount = 0;
    let sentTotal = 0, sentCount = 0;
    let paidTotal = 0, paidCount = 0;
    let overdueTotal = 0, overdueCount = 0;

    for (const inv of invoices) {
      if (inv.status === "draft") {
        draftTotal += inv.total;
        draftCount++;
        continue;
      }

      if (inv.status === "paid") {
        paidTotal += inv.total;
        paidCount++;
        continue;
      }

      if (inv.status === "partially_paid") {
        // Fetch actual payments to split between paid and remaining
        const allPayments = await ctx.db
          .query("payments")
          .filter((q) => q.eq(q.field("invoiceId"), inv._id))
          .collect();
        const totalPaid = allPayments.reduce((sum, p) => sum + p.amount, 0);
        const remaining = inv.total - totalPaid;

        paidTotal += totalPaid;

        if (remaining > 0) {
          if (inv.dueDate < now) {
            overdueTotal += remaining;
          } else {
            sentTotal += remaining;
          }
        }
        continue;
      }

      // "sent", "overdue", or other unpaid status — dynamically detect overdue
      const isOverdue = inv.status === "overdue" || inv.dueDate < now;
      if (isOverdue) {
        overdueTotal += inv.total;
        overdueCount++;
      } else {
        sentTotal += inv.total;
        sentCount++;
      }
    }

    return {
      draftTotal,
      draftCount,
      sentTotal,
      sentCount,
      paidTotal,
      paidCount,
      overdueTotal,
      overdueCount,
    };
  },
});

export const getInvoiceEmailDraft = query({
  args: { id: v.id("invoices") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);

    const invoice = await ctx.db.get(args.id);
    if (!invoice || !(await canAccessUser(ctx, userId, invoice.userId))) throw new Error("Invoice not found");

    const client = await ctx.db.get(invoice.clientId);
    if (!client || client.userId !== userId || !client.email) throw new Error("Client email not found");

    const lineItemsHtml = invoice.lineItems
      .map(
        (item) => `
      <tr>
        <td>${item.description}</td>
        <td>${item.quantity}</td>
        <td>KES ${item.rate}</td>
        <td>KES ${item.amount}</td>
      </tr>
    `
      )
      .join("");

    const subject = `Invoice #${invoice.invoiceNumber}`;
    const html = `
        <h1>Invoice #${invoice.invoiceNumber}</h1>
        <p><strong>Due Date:</strong> ${new Date(invoice.dueDate).toLocaleDateString()}</p>
        <table border="1" cellpadding="5" cellspacing="0">
          <thead>
            <tr>
              <th>Description</th>
              <th>Qty</th>
              <th>Rate</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            ${lineItemsHtml}
          </tbody>
        </table>
        <h3>Total: KES ${invoice.total.toFixed(2)}</h3>
        <p>Please pay by the due date.</p>
      `;

    return {
      to: client.email,
      subject,
      html,
      clientId: invoice.clientId,
    };
  },
});

export const markSent = mutation({
  args: { id: v.id("invoices") },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    await assertFirmWriter(ctx, userId!);
    const invoice = await ctx.db.get(args.id);
    if (!invoice || !(await canAccessUser(ctx, userId, invoice.userId))) {
      throw new Error("Not authorized to update this invoice");
    }
    await ctx.db.patch(args.id, { status: "sent" });
    return { success: true };
  },
});

export const sendInvoiceEmail = mutation({
  args: { id: v.id("invoices") },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    await assertFirmWriter(ctx, userId!);
    const invoice = await ctx.db.get(args.id);
    if (!invoice || !(await canAccessUser(ctx, userId, invoice.userId))) throw new Error("Invoice not found");

    // Mark as sent first so it always reflects in billing stats
    await ctx.db.patch(args.id, { status: "sent" });

    // Best-effort email sending — don't block the status update
    try {
      const client = await ctx.db.get(invoice.clientId);
      if (!client || !client.email) return;

      const lineItemsHtml = invoice.lineItems.map(item => `
        <tr>
          <td>${item.description}</td>
          <td>${item.quantity}</td>
          <td>KES ${item.rate}</td>
          <td>KES ${item.amount}</td>
        </tr>
      `).join("");

      let paymentInstructionsHtml = "";
      if (invoice.paymentMethodIds && invoice.paymentMethodIds.length > 0) {
        const paymentMethods: any[] = [];
        for (const methodId of invoice.paymentMethodIds) {
          const method = await ctx.db.get(methodId);
          if (method && method.isActive) {
            paymentMethods.push(method);
          }
        }

        if (paymentMethods.length > 0) {
          paymentInstructionsHtml = `
            <h2>Payment Instructions</h2>
            <div style="background-color: #f9fafb; padding: 20px; border-radius: 8px; margin: 20px 0;">
          `;

          for (const method of paymentMethods) {
            paymentInstructionsHtml += `<p style="margin: 0 0 10px 0;"><strong>${method.displayName}</strong></p>`;

            if (method.details && Array.isArray(method.details)) {
              for (const detail of method.details) {
                if (detail.label && detail.value) {
                  paymentInstructionsHtml += `<p style="margin: 0 0 4px 0;"><span style="font-weight: 600;">${detail.label}:</span> ${detail.value}</p>`;
                }
              }
            }

            paymentInstructionsHtml += `<hr style="margin: 15px 0; border: none; border-top: 1px solid #e5e7eb;" />`;
          }

          paymentInstructionsHtml += `</div>`;
        }
      }

      await ctx.scheduler.runAfter(0, api.email.actions.sendInvoice, {
        to: client.email,
        invoiceNumber: invoice.invoiceNumber ?? String(invoice._id),
        amount: invoice.total,
        dueDate: new Date(invoice.dueDate).toLocaleDateString(),
        html: `
          <h1>Invoice #${invoice.invoiceNumber}</h1>
          <p><strong>Due Date:</strong> ${new Date(invoice.dueDate).toLocaleDateString()}</p>
          <table border="1" cellpadding="5" cellspacing="0">
            <thead>
              <tr>
                <th>Description</th>
                <th>Qty</th>
                <th>Rate</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              ${lineItemsHtml}
            </tbody>
          </table>
          <h3>Total: KES ${invoice.total.toFixed(2)}</h3>
          ${paymentInstructionsHtml}
          <p>Please pay by the due date.</p>
        `,
      });
    } catch (error) {
      console.error("Failed to send invoice email:", error);
    }
  },
});

export const getPaymentReminderEmailDraft = query({
  args: { invoiceId: v.id("invoices") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);

    const invoice = await ctx.db.get(args.invoiceId);
    if (!invoice || !(await canAccessUser(ctx, userId, invoice.userId))) throw new Error("Invoice not found");

    const client = await ctx.db.get(invoice.clientId);
    if (!client || !client.email) throw new Error("Client email not found");

    const dueDate = new Date(invoice.dueDate).toLocaleDateString();
    const subject = `Payment Reminder: Invoice #${invoice.invoiceNumber}`;
    const html = `
      <p>Hello ${client.firstName || client.name || "Client"},</p>
      <p>This is a friendly reminder that invoice <strong>#${invoice.invoiceNumber}</strong> is due on <strong>${dueDate}</strong>.</p>
      <p><strong>Amount due:</strong> KES ${invoice.total.toLocaleString()}</p>
      <p>If you have already paid, please ignore this message.</p>
      <p>Regards,<br/>LegalFlow Billing</p>
    `;

    return { to: client.email, subject, html, clientId: invoice.clientId };
  },
});

export const markPaymentReminderSent = mutation({
  args: { invoiceId: v.id("invoices") },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    await assertFirmWriter(ctx, userId!);
    const invoice = await ctx.db.get(args.invoiceId);
    if (!invoice || !(await canAccessUser(ctx, userId, invoice.userId))) {
      throw new Error("Not authorized to update this invoice");
    }
    await ctx.db.patch(args.invoiceId, {
      reminderSent: true,
      reminderSentAt: Date.now(),
    });
    return { success: true };
  },
});

// Send payment reminder for sent or overdue invoices via Gmail
export const sendPaymentReminder = mutation({
  args: {
    invoiceId: v.id("invoices"),
    customMessage: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    await assertFirmWriter(ctx, userId!);
    const invoice = await ctx.db.get(args.invoiceId);
    if (!invoice || !(await canAccessUser(ctx, userId, invoice.userId))) {
      throw new Error("Not authorized to update this invoice");
    }

    // Schedule the reminder email to be sent via internal mutation
    await ctx.scheduler.runAfter(0, internal.invoiceReminders.sendReminderEmail, {
      invoiceId: args.invoiceId,
    });

    return { success: true };
  },
});

// Mark invoice as paid
export const markPaid = mutation({
  args: {
    id: v.id("invoices"),
    paymentMethod: v.optional(v.string()),
    paidDate: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    await assertFirmWriter(ctx, userId!);
    const invoice = await ctx.db.get(args.id);
    if (!invoice || !(await canAccessUser(ctx, userId, invoice.userId))) {
      throw new Error("Not authorized to update this invoice");
    }
    await ctx.db.patch(args.id, {
      status: "paid",
      paidDate: args.paidDate ?? Date.now(),
      ...(args.paymentMethod ? { paymentMethod: args.paymentMethod } : {}),
    });
    await auditServerEvent(ctx, {
      userId,
      activityType: "data_update",
      entityType: "invoice",
      entityId: args.id,
      entityName: invoice.invoiceNumber,
      action: "markPaid",
    });
    return args.id;
  },
});

// Create recurring invoice schedule
export const createRecurring = mutation({
  args: {
    clientId: v.id("clients"),
    description: v.string(),
    amount: v.number(),
    frequency: v.string(), // weekly, biweekly, monthly, quarterly, yearly
    startDate: v.number(),
    endDate: v.optional(v.number()),
    dayOfMonth: v.optional(v.number()), // For monthly: 1-28
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    await assertFirmWriter(ctx, userId!);

    // Create recurring invoice record
    const recurringId = await ctx.db.insert("recurringInvoices", {
      userId: userId!,
      clientId: args.clientId,
      description: args.description,
      amount: args.amount,
      frequency: args.frequency,
      dayOfMonth: args.dayOfMonth ?? 1,
      endDate: args.endDate,
      isActive: true,
      lastGenerated: undefined,
      nextGeneration: args.startDate,
      createdAt: Date.now(),
    });

    return recurringId;
  },
});

// Query to get all active recurring invoices
export const listRecurring = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    return await ctx.db
      .query("recurringInvoices")
      .withIndex("by_user", (q) => q.eq("userId", userId!))
      .filter((q) => q.eq(q.field("isActive"), true))
      .collect();
  },
});

// Query to get recurring invoices for a client
export const listRecurringByClient = query({
  args: { clientId: v.id("clients") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    return await ctx.db
      .query("recurringInvoices")
      .withIndex("by_client", (q) => q.eq("clientId", args.clientId))
      .filter((q) => q.and(q.eq(q.field("isActive"), true), q.eq(q.field("userId"), userId!)))
      .collect();
  },
});

// Deactivate recurring invoice
export const deactivateRecurring = mutation({
  args: { id: v.id("recurringInvoices") },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    await assertFirmWriter(ctx, userId!);
    const recurring = await ctx.db.get(args.id);
    if (!recurring || recurring.userId !== userId) {
      throw new Error("Not authorized to deactivate this schedule");
    }
    await ctx.db.patch(args.id, { isActive: false });
  },
});
