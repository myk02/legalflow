/**
 * Internal Paystack helpers (queries + mutations).
 *
 * These live in their own module so other files can call them via
 * `internal.paystackInternal.*`. Functions here are deliberately
 * self-contained (no `internal.<same-module>` references) to avoid
 * circular type inference in Convex's generated API.
 */

import { internalMutation, internalQuery } from "./_generated/server";
import { v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { addPeriod } from "./lib/paystackLogic";

export const getUserByClerkId = internalQuery({
  args: { clerkId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
      .first();
  },
});

export const getPaymentByReference = internalQuery({
  args: { reference: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("paystackPayments")
      .withIndex("by_reference", (q) => q.eq("reference", args.reference))
      .unique();
  },
});

export const getLatestPaymentByClerkId = internalQuery({
  args: { clerkId: v.string() },
  handler: async (ctx, args) => {
    // _creationTime is appended to index keys, so desc-first = most recent.
    return await ctx.db
      .query("paystackPayments")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
      .order("desc")
      .first();
  },
});

/**
 * Activate/extend a subscription after a verified successful KES payment.
 * Idempotent per transaction reference (webhooks can fire repeatedly).
 */
export const applySuccessfulPayment = internalMutation({
  args: {
    reference: v.string(),
    plan: v.union(v.literal("monthly"), v.literal("yearly")),
    amount: v.number(),
    currency: v.string(),
    clerkId: v.optional(v.string()),
    email: v.optional(v.string()),
    customerCode: v.optional(v.string()),
    channel: v.optional(v.string()),
    paidAt: v.number(),
    source: v.union(v.literal("verify"), v.literal("webhook")),
  },
  handler: async (ctx, args) => {
    const now = Date.now();

    // Idempotency guard: skip if this exact payment was already applied.
    const existingPayment = await ctx.db
      .query("paystackPayments")
      .withIndex("by_reference", (q) => q.eq("reference", args.reference))
      .unique();
    if (existingPayment) {
      return { applied: false as const, reason: "already_processed" };
    }

    // Resolve the paying user: clerkId metadata -> customer code -> email.
    // Resolve BEFORE writing the ledger row so that a payment we cannot
    // attribute is not recorded as processed — webhook redeliveries and
    // confirm calls can then retry once the user record exists (e.g. while
    // a fresh Clerk signup is still syncing).
    let user: Doc<"users"> | null = null;
    if (args.clerkId) {
      user = await ctx.db
        .query("users")
        .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId as string))
        .first();
    }
    if (!user && args.customerCode) {
      const all = await ctx.db.query("users").collect();
      user = all.find((u) => u.paystackCustomerCode === args.customerCode) ?? null;
    }
    if (!user) {
      const email = (args.email || "").trim().toLowerCase();
      if (email) {
        const all = await ctx.db.query("users").collect();
        user = all.find((u) => (u.email || "").trim().toLowerCase() === email) ?? null;
      }
    }

    if (!user) {
      return { applied: false as const, reason: "user_not_found" };
    }

    await ctx.db.insert("paystackPayments", {
      reference: args.reference,
      userId: user._id,
      clerkId: args.clerkId ?? user.clerkId,
      email: user.email ?? args.email,
      plan: args.plan,
      amount: args.amount,
      currency: args.currency,
      status: "success",
      channel: args.channel,
      customerCode: args.customerCode,
      source: args.source,
      paidAt: args.paidAt > 0 ? args.paidAt : now,
    });

    // Extend an active subscription from its current end date so renewals
    // stack correctly; start a fresh period if it lapsed.
    const base =
      user.subscriptionStatus === "active" &&
      user.subscriptionEndDate &&
      user.subscriptionEndDate > now
        ? user.subscriptionEndDate
        : now;
    const subscriptionEndDate = addPeriod(base, args.plan);

    await ctx.db.patch(user._id, {
      subscriptionStatus: "active",
      subscriptionPlan: args.plan,
      subscriptionStartDate:
        !user.subscriptionStartDate ||
        user.subscriptionEndDate === undefined ||
        user.subscriptionEndDate <= now
          ? now
          : user.subscriptionStartDate,
      subscriptionEndDate,
      paystackCustomerCode: args.customerCode ?? user.paystackCustomerCode,
      lastPaymentReference: args.reference,
      trialStatus: "converted",
      updatedAt: now,
    });

    await ctx.db.insert("subscriptionEvents", {
      userId: user._id,
      eventType: `payment_received_${args.plan}`,
      eventData: {},
      timestamp: now,
    });

    return { applied: true as const, subscriptionEndDate };
  },
});

/**
 * Paystack told us a subscription was disabled (customer cancelled in
 * Paystack, or the provider disabled it after failed renewals). Access is
 * kept until subscriptionEndDate elapses — evaluateAccess treats
 * "cancelled" with remaining paid time as subscribed.
 */
export const markSubscriptionDisabled = internalMutation({
  args: {
    customerCode: v.optional(v.string()),
    email: v.optional(v.string()),
    subscriptionCode: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();

    let user: Doc<"users"> | null = null;
    if (args.customerCode) {
      const all = await ctx.db.query("users").collect();
      user = all.find((u) => u.paystackCustomerCode === args.customerCode) ?? null;
    }
    if (!user && args.email) {
      const email = args.email.trim().toLowerCase();
      const all = await ctx.db.query("users").collect();
      user = all.find((u) => (u.email || "").trim().toLowerCase() === email) ?? null;
    }
    if (!user || user.subscriptionStatus !== "active") {
      return { updated: false as const };
    }

    await ctx.db.patch(user._id, {
      subscriptionStatus: "cancelled",
      updatedAt: now,
    });

    await ctx.db.insert("subscriptionEvents", {
      userId: user._id,
      eventType: "subscription_disabled",
      eventData: { subscriptionCode: args.subscriptionCode },
      timestamp: now,
    });

    return { updated: true as const };
  },
});

/**
 * A refund completed on Paystack. For subscription payments this revokes
 * access immediately (end date clamped to now); invoice payments are left
 * for manual reconciliation since money already credited may need clawback.
 */
export const applyRefundProcessed = internalMutation({
  args: {
    reference: v.string(),
    amountSubunits: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();

    const ledger = await ctx.db
      .query("paystackPayments")
      .withIndex("by_reference", (q) => q.eq("reference", args.reference))
      .unique();
    if (!ledger) {
      await ctx.db.insert("subscriptionEvents", {
        userId: "unattributed",
        eventType: "paystack_refund_unmatched",
        eventData: { reference: args.reference },
        timestamp: now,
      });
      return { updated: false as const };
    }

    // Mark the ledger row.
    await ctx.db.patch(ledger._id, { status: "refunded" });

    await ctx.db.insert("subscriptionEvents", {
      userId: ledger.userId,
      eventType: "paystack_refund_processed",
      eventData: { reference: args.reference, amount: args.amountSubunits },
      timestamp: now,
    });

    // Subscription refunds end paid access right away. The 7-day
    // money-back guarantee (ToS §4.2) applies to the first payment only,
    // which is exactly the window where this matters.
    const isSubscription =
      ledger.plan === "monthly" || ledger.plan === "yearly";
    if (isSubscription && ledger.userId) {
      const user = await ctx.db.get(ledger.userId);
      if (user && user.subscriptionStatus === "active") {
        await ctx.db.patch(user._id, {
          subscriptionStatus: "refunded",
          subscriptionEndDate: Math.min(user.subscriptionEndDate ?? now, now),
          updatedAt: now,
        });
        await ctx.db.insert("subscriptionEvents", {
          userId: user._id,
          eventType: "subscription_access_ended_refund",
          eventData: { reference: args.reference },
          timestamp: now,
        });
      }
    }

    return { updated: true as const };
  },
});

/**
 * Audit-only record of other Paystack events (charge.failure, etc.) against
 * the best-matching user, if any. Refunds do NOT automatically revoke
 * access unless handled by applyRefundProcessed.
 */
export const logPaystackEvent = internalMutation({
  args: {
    event: v.string(),
    reference: v.optional(v.string()),
    customerCode: v.optional(v.string()),
    email: v.optional(v.string()),
    amount: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    let user: Doc<"users"> | null = null;
    if (args.customerCode) {
      const all = await ctx.db.query("users").collect();
      user = all.find((u) => u.paystackCustomerCode === args.customerCode) ?? null;
    }
    if (!user && args.reference) {
      const reference = args.reference;
      const payment = await ctx.db
        .query("paystackPayments")
        .withIndex("by_reference", (q) => q.eq("reference", reference))
        .unique();
      const clerkId = payment?.clerkId;
      if (payment && clerkId) {
        user =
          (await ctx.db
            .query("users")
            .withIndex("by_clerk_id", (q) => q.eq("clerkId", clerkId))
            .first()) ?? null;
      }
    }

    await ctx.db.insert("subscriptionEvents", {
      userId: user?._id ?? "unattributed",
      eventType: `paystack_${args.event.replace(/\./g, "_")}`,
      eventData: {
        reference: args.reference,
        amount: args.amount,
        customerCode: args.customerCode,
        email: args.email,
      },
      timestamp: Date.now(),
    });

    return { logged: true as const };
  },
});
