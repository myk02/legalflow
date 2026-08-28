import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireStaff, requireActiveStaff, getAuthUserId } from "./auth";

export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    return await ctx.db
      .query("timeEntries")
      .withIndex("by_user", (q) => q.eq("userId", userId!))
      .collect();
  },
});

export const getByMatter = query({
  args: { matterId: v.id("matters") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    return await ctx.db
      .query("timeEntries")
      .withIndex("by_user", (q) => q.eq("userId", userId!))
      .filter((q) => q.eq(q.field("matterId"), args.matterId))
      .collect();
  },
});

export const listByMatter = query({
  args: { matterId: v.id("matters") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    return await ctx.db
      .query("timeEntries")
      .withIndex("by_user", (q) => q.eq("userId", userId!))
      .filter((q) => q.eq(q.field("matterId"), args.matterId))
      .collect();
  },
});

export const create = mutation({
  args: {
    matterId: v.id("matters"),
    attorneyId: v.string(),
    date: v.number(),
    duration: v.number(),
    description: v.string(),
    billableRate: v.number(),
    billed: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const entryId = await ctx.db.insert("timeEntries", {
      ...args,
      userId: userId!,
      billed: args.billed ?? false,
      invoiceId: undefined,
    });
    return entryId;
  },
});

export const update = mutation({
  args: {
    id: v.id("timeEntries"),
    duration: v.optional(v.number()),
    description: v.optional(v.string()),
    billableRate: v.optional(v.number()),
    billed: v.optional(v.boolean()),
    invoiceId: v.optional(v.id("invoices")),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const { id, ...updates } = args;
    const entry = await ctx.db.get(id);
    if (!entry || entry.userId !== userId) {
      throw new Error("Not authorized to update this time entry");
    }
    if (updates.invoiceId) {
      const invoice = await ctx.db.get(updates.invoiceId);
      if (!invoice || invoice.userId !== userId) {
        throw new Error("Not authorized to link this time entry to that invoice");
      }
    }
    await ctx.db.patch(id, updates);
    return id;
  },
});

export const delete_ = mutation({
  args: { id: v.id("timeEntries") },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const entry = await ctx.db.get(args.id);
    if (!entry || entry.userId !== userId) {
      throw new Error("Not authorized to delete this time entry");
    }
    await ctx.db.delete(args.id);
  },
});

export const getUnbilled = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    return await ctx.db
      .query("timeEntries")
      .withIndex("by_user", (q) => q.eq("userId", userId!))
      .filter((q) => q.eq(q.field("billed"), false))
      .collect();
  },
});

export const getTotalByMatter = query({
  args: { matterId: v.id("matters") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const entries = await ctx.db
      .query("timeEntries")
      .withIndex("by_user", (q) => q.eq("userId", userId!))
      .filter((q) => q.eq(q.field("matterId"), args.matterId))
      .collect();
    
    const totalHours = entries.reduce((sum, entry) => sum + entry.duration, 0);
    const totalAmount = entries.reduce((sum, entry) => sum + (entry.duration * entry.billableRate), 0);
    
    return { totalHours, totalAmount, entryCount: entries.length };
  },
});

// New function for widget system
export const getLiveTimeEntries = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    // Get recent time entries for live tracking
    return await ctx.db
      .query("timeEntries")
      .withIndex("by_user", (q) => q.eq("userId", userId!))
      .order("desc")
      .take(10);
  },
});
