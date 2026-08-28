/**
 * Internal invoice-payment helpers (webhook + confirm path).
 *
 * applySuccessfulInvoicePayment is idempotent per transaction reference:
 * both the Paystack webhook and the browser fallback call it, so the
 * paystackPayments unique reference guard decides who wins.
 */

import { internalMutation, internalQuery } from "./_generated/server";
import { v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { api } from "./_generated/api";

export const getContextByToken = internalQuery({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    if (!args.token || args.token.length < 16) return null;
    const invoice = await ctx.db
      .query("invoices")
      .withIndex("by_public_token", (q) => q.eq("publicToken", args.token))
      .first();
    if (!invoice) return null;

    const priorPayments = await ctx.db
      .query("payments")
      .withIndex("by_invoice", (q) => q.eq("invoiceId", invoice._id))
      .collect();
    const paid = priorPayments.reduce((sum, p) => sum + p.amount, 0);
    const balanceDue = Math.max(0, Math.round((invoice.total - paid) * 100) / 100);

    const client = await ctx.db.get(invoice.clientId);

    return {
      invoiceId: invoice._id as string,
      balanceDue,
      isSettled: balanceDue <= 0,
      payerEmail: client?.email ?? "",
      invoiceNumber: invoice.invoiceNumber ?? "",
    };
  },
});

export const getInvoiceByToken = internalQuery({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    if (!args.token || args.token.length < 16) return null;
    return await ctx.db
      .query("invoices")
      .withIndex("by_public_token", (q) => q.eq("publicToken", args.token))
      .first();
  },
});

export const applySuccessfulInvoicePayment = internalMutation({
  args: {
    reference: v.string(),
    amountSubunits: v.number(),
    currency: v.string(),
    channel: v.optional(v.string()),
    paidAt: v.number(),
    publicToken: v.string(),
    payerEmail: v.optional(v.string()),
    source: v.union(v.literal("verify"), v.literal("webhook")),
  },
  handler: async (ctx, args): Promise<{ applied: boolean; reason?: string }> => {
    // Idempotency ledger — shared with subscription payments.
    const existingPayment = await ctx.db
      .query("paystackPayments")
      .withIndex("by_reference", (q) => q.eq("reference", args.reference))
      .unique();
    if (existingPayment) {
      return { applied: false, reason: "already_processed" };
    }

    const target: Doc<"invoices"> | null = await ctx.db
      .query("invoices")
      .withIndex("by_public_token", (q) => q.eq("publicToken", args.publicToken))
      .first();
    if (!target) {
      return { applied: false, reason: "invoice_not_found" };
    }

    // Attribute the ledger row to the invoice owner's users record when
    // resolvable so billing history stays queryable per firm.
    const ownerUser = target.userId
      ? await ctx.db
          .query("users")
          .withIndex("by_clerk_id", (q) => q.eq("clerkId", target.userId!))
          .first()
      : null;

    const method =
      args.channel === "mobile_money"
        ? "mpesa"
        : args.channel === "card"
          ? "card"
          : args.channel ?? "online";
    const now = Date.now();

    // Billing ledger entry (audit trail shared with subscriptions).
    await ctx.db.insert("paystackPayments", {
      reference: args.reference,
      userId: ownerUser?._id,
      email: args.payerEmail ?? undefined,
      plan: "invoice",
      amount: args.amountSubunits,
      currency: args.currency,
      status: "success",
      channel: args.channel,
      source: args.source,
      paidAt: args.paidAt > 0 ? args.paidAt : now,
    });

    // Firm-visible payment record.
    const paymentId = await ctx.db.insert("payments", {
      userId: target.userId,
      invoiceId: target._id,
      clientId: target.clientId,
      amount: Math.round(args.amountSubunits) / 100,
      paymentDate: args.paidAt > 0 && args.paidAt <= now ? args.paidAt : now,
      method,
      reference: args.reference,
      receiptSent: false,
    });

    // Recompute settlement from all recorded payments.
    const allPayments = await ctx.db
      .query("payments")
      .withIndex("by_invoice", (q) => q.eq("invoiceId", target._id))
      .collect();
    const totalPaid = allPayments.reduce((sum, p) => sum + p.amount, 0);
    const balance = Math.round((target.total - totalPaid) * 100) / 100;

    if (balance <= 0) {
      await ctx.db.patch(target._id, {
        status: "paid",
        paidDate: now,
        paymentMethod: method,
      });
    } else {
      await ctx.db.patch(target._id, {
        status: "partially_paid",
        paymentMethod: method,
      });
    }

    // Email the receipt asynchronously.
    await ctx.scheduler.runAfter(0, api.payments.sendPaymentReceipt, { paymentId });

    return { applied: true };
  },
});
