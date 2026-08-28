import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireStaff, getAuthUserId } from "./auth";

export const get = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const summary = await ctx.db
      .query("billingSummary")
      .withIndex("by_user", (q) => q.eq("userId", userId!))
      .first();
    return summary ?? null;
  },
});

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
