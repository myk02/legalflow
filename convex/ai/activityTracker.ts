/**
 * AI Activity Tracker
 * Automatically detects billable activities and suggests time entries
 * 
 * Mutations and queries — no Node.js runtime needed.
 * Actions are in activityAnalyzer.ts.
 */

import { internalMutation, mutation, query } from "../_generated/server";
import { v } from "convex/values";
import { getAuthUserId, requireActiveStaff, requireStaff } from "../auth";

/**
 * Save AI suggestion to database
 */
export const saveSuggestion = internalMutation({
  args: {
    userId: v.string(),
    activityType: v.string(),
    suggestion: v.object({
      duration: v.number(),
      description: v.string(),
      confidence: v.number(),
      billable: v.boolean(),
      clientName: v.optional(v.string()),
      matterReference: v.optional(v.string()),
      estimatedValue: v.optional(v.number()),
    }),
    rawData: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("aiActivityLog", {
      userId: args.userId,
      activityType: args.activityType,
      rawData: args.rawData,
      suggestedTimeEntry: {
        duration: args.suggestion.duration,
        description: args.suggestion.description,
        confidence: args.suggestion.confidence,
        billable: args.suggestion.billable,
        clientName: args.suggestion.clientName,
        estimatedValue: args.suggestion.estimatedValue,
      },
      status: "pending",
      createdAt: Date.now(),
    });
  },
});

/**
 * Get pending AI suggestions for a user
 */
export const getPendingSuggestions = query({
  args: {
    userId: v.string(),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const authUserId = await getAuthUserId(ctx);
    if (!authUserId || args.userId !== authUserId) {
      throw new Error("Forbidden");
    }

    return await ctx.db
      .query("aiActivityLog")
      .withIndex("by_user_status", (q) =>
        q.eq("userId", args.userId).eq("status", "pending")
      )
      .order("desc")
      .take(10);
  },
});

/**
 * Get all suggestions for dashboard stats
 */
export const getSuggestionsStats = query({
  args: {
    userId: v.string(),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const authUserId = await getAuthUserId(ctx);
    if (!authUserId || args.userId !== authUserId) {
      throw new Error("Forbidden");
    }

    const pending = await ctx.db
      .query("aiActivityLog")
      .withIndex("by_user_status", (q) =>
        q.eq("userId", args.userId).eq("status", "pending")
      )
      .collect();

    const totalHours = pending.reduce(
      (sum, s) => sum + (s.suggestedTimeEntry?.duration || 0),
      0
    );
    const totalValue = pending.reduce(
      (sum, s) => sum + (s.suggestedTimeEntry?.estimatedValue || 0),
      0
    );

    return {
      count: pending.length,
      totalHours,
      totalValue,
    };
  },
});

/**
 * Accept AI suggestion and create time entry
 */
export const acceptSuggestion = mutation({
  args: {
    suggestionId: v.id("aiActivityLog"),
    matterId: v.id("matters"),
    adjustedDuration: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthorized");

    const suggestion = await ctx.db.get(args.suggestionId);
    if (!suggestion) throw new Error("Suggestion not found");
    if (suggestion.userId !== userId) {
      throw new Error("Not authorized to accept this suggestion");
    }

    const matter = await ctx.db.get(args.matterId);
    if (!matter) throw new Error("Matter not found");
    if (matter.userId !== userId) {
      throw new Error("Not authorized to access this matter");
    }

    // Create time entry
    const timeEntryId = await ctx.db.insert("timeEntries", {
      userId,
      matterId: args.matterId,
      attorneyId: suggestion.userId,
      date: Date.now(),
      duration: (args.adjustedDuration || suggestion.suggestedTimeEntry?.duration || 0.5) * 60,
      description: suggestion.suggestedTimeEntry?.description || "Legal work",
      billableRate: matter.billingRate || 350,
      billed: false,
    });

    // Update suggestion status
    await ctx.db.patch(args.suggestionId, {
      status: "accepted",
      acceptedTimeEntryId: timeEntryId,
      processedAt: Date.now(),
    });

    return timeEntryId;
  },
});

/**
 * Reject AI suggestion
 */
export const rejectSuggestion = mutation({
  args: {
    id: v.id("aiActivityLog"),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthorized");

    const suggestion = await ctx.db.get(args.id);
    if (!suggestion) throw new Error("Suggestion not found");
    if (suggestion.userId !== userId) {
      throw new Error("Not authorized to reject this suggestion");
    }

    await ctx.db.patch(args.id, {
      status: "rejected",
      processedAt: Date.now(),
    });
  },
});
