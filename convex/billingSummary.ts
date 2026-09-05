import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireStaff, getAuthUserId } from "./auth";
import { getBillingTotals } from "./lib/billingTotals";

/**
 * Billing summary — COMPUTED (Phase 3d).
 * `get` derives { unbilledTime, sent, paid, overdue } from invoices +
 * timeEntries via lib/billingTotals (same helper as reports.getDashboardStats).
 * `update` is a deprecated legacy writer: the table it maintains is no
 * longer read. Kept so any hidden caller doesn't break; remove in 1 release.
 */
export const get = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const { paid, overdue, sent, unbilledTime } = await getBillingTotals(ctx, userId);
    return { userId, unbilledTime, sent, paid, overdue, updatedAt: Date.now() };
  },
});

/** @deprecated No longer read — `get` is computed. Remove in 1 release. */
export const update = mutation({
  args: {
    unbilledTime: v.number(),
    sent: v.number(),
    paid: v.number(),
    overdue: v.number(),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const existing = await ctx.db
      .query("billingSummary")
      .withIndex("by_user", (q) => q.eq("userId", userId!))
      .first();

    const data = {
      userId: userId!,
      unbilledTime: args.unbilledTime,
      sent: args.sent,
      paid: args.paid,
      overdue: args.overdue,
      updatedAt: Date.now(),
    };

    if (existing) {
      await ctx.db.patch(existing._id, data);
      return existing._id;
    }
    return await ctx.db.insert("billingSummary", data);
  },
});
