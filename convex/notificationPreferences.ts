import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireStaff, getAuthUserId } from "./auth";

const DEFAULT_PREFS = {
  appointmentConfirmation: true,
  appointmentReminder: true,
  appointmentCancellation: true,
  invoiceCreated: true,
  invoiceOverdue: true,
  paymentReceipt: true,
  taskUpcoming: true,
  taskOverdue: true,
  caseUpdate: true,
  clientWelcome: true,
  weeklyDigest: true,
  useAiTemplates: true,
};

export const get = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const prefs = await ctx.db
      .query("notificationPreferences")
      .withIndex("by_user", (q) => q.eq("userId", userId!))
      .first();
    return prefs;
  },
});

export const upsert = mutation({
  args: {
    appointmentConfirmation: v.optional(v.boolean()),
    appointmentReminder: v.optional(v.boolean()),
    appointmentCancellation: v.optional(v.boolean()),
    invoiceCreated: v.optional(v.boolean()),
    invoiceOverdue: v.optional(v.boolean()),
    paymentReceipt: v.optional(v.boolean()),
    taskUpcoming: v.optional(v.boolean()),
    taskOverdue: v.optional(v.boolean()),
    caseUpdate: v.optional(v.boolean()),
    clientWelcome: v.optional(v.boolean()),
    weeklyDigest: v.optional(v.boolean()),
    useAiTemplates: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);

    const existing = await ctx.db
      .query("notificationPreferences")
      .withIndex("by_user", (q) => q.eq("userId", userId!))
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        ...args,
        updatedAt: Date.now(),
      });
      return existing._id;
    }

    return await ctx.db.insert("notificationPreferences", {
      userId: userId!,
      ...DEFAULT_PREFS,
      ...args,
      updatedAt: Date.now(),
    });
  },
});

export const checkPreference = query({
  args: {
    notificationType: v.union(
      v.literal("appointmentConfirmation"),
      v.literal("appointmentReminder"),
      v.literal("appointmentCancellation"),
      v.literal("invoiceCreated"),
      v.literal("invoiceOverdue"),
      v.literal("paymentReceipt"),
      v.literal("taskUpcoming"),
      v.literal("taskOverdue"),
      v.literal("caseUpdate"),
      v.literal("clientWelcome"),
      v.literal("weeklyDigest")
    ),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return true;

    const prefs = await ctx.db
      .query("notificationPreferences")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (!prefs) return true;

    return prefs[args.notificationType] ?? true;
  },
});

export const shouldUseAiTemplates = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return true;

    const prefs = await ctx.db
      .query("notificationPreferences")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (!prefs) return true;

    return prefs.useAiTemplates ?? true;
  },
});
