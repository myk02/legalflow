/**
 * AI Insights Engine
 * Generates smart notifications and recommendations
 */

import { mutation, query } from "../_generated/server";
import { v } from "convex/values";
import { getAuthUserId, requireActiveStaff, requireStaff } from "../auth";

/**
 * Create an AI insight
 */
export const createInsight = mutation({
  args: {
    userId: v.string(),
    type: v.string(),
    priority: v.string(),
    title: v.string(),
    description: v.string(),
    actionable: v.boolean(),
    actionUrl: v.optional(v.string()),
    actionLabel: v.optional(v.string()),
    metadata: v.optional(v.any()),
    expiresAt: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId || args.userId !== userId) {
      throw new Error("Forbidden");
    }

    return await ctx.db.insert("aiInsights", {
      userId: args.userId,
      type: args.type,
      priority: args.priority,
      title: args.title,
      description: args.description,
      actionable: args.actionable,
      actionUrl: args.actionUrl,
      actionLabel: args.actionLabel,
      metadata: args.metadata,
      dismissed: false,
      createdAt: Date.now(),
      expiresAt: args.expiresAt,
    });
  },
});

/**
 * Get active insights for user
 */
export const getActiveInsights = query({
  args: {
    userId: v.string(),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId || args.userId !== userId) {
      throw new Error("Forbidden");
    }

    const now = Date.now();
    
    const insights = await ctx.db
      .query("aiInsights")
      .withIndex("by_user_created", (q) => q.eq("userId", args.userId))
      .filter((q) => q.eq(q.field("dismissed"), false))
      .order("desc")
      .take(10);

    // Filter out expired insights
    return insights.filter(
      (insight) => !insight.expiresAt || insight.expiresAt > now
    );
  },
});

/**
 * Get insights by priority
 */
export const getInsightsByPriority = query({
  args: {
    userId: v.string(),
    priority: v.string(),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId || args.userId !== userId) {
      throw new Error("Forbidden");
    }

    return await ctx.db
      .query("aiInsights")
      .withIndex("by_user_priority", (q) =>
        q.eq("userId", args.userId)
          .eq("priority", args.priority)
          .eq("dismissed", false)
      )
      .order("desc")
      .take(5);
  },
});

/**
 * Dismiss an insight
 */
export const dismissInsight = mutation({
  args: {
    id: v.id("aiInsights"),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthorized");

    const insight = await ctx.db.get(args.id);
    if (!insight) throw new Error("Insight not found");
    if (insight.userId !== userId) {
      throw new Error("Not authorized to dismiss this insight");
    }

    await ctx.db.patch(args.id, {
      dismissed: true,
      dismissedAt: Date.now(),
    });
  },
});

/**
 * Generate deadline risk insights
 */
export const generateDeadlineRiskInsights = mutation({
  args: {
    userId: v.string(),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId || args.userId !== userId) {
      throw new Error("Forbidden");
    }

    // Get upcoming tasks for the user
    const tasks = await ctx.db
      .query("tasks")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .filter((q) => q.eq(q.field("status"), "Pending"))
      .collect();

    const now = Date.now();
    const threeDays = 3 * 24 * 60 * 60 * 1000;
    const oneWeek = 7 * 24 * 60 * 60 * 1000;

    let highRiskCount = 0;
    let mediumRiskCount = 0;

    for (const task of tasks) {
      if (!task.dueDate) continue;
      const timeUntil = task.dueDate - now;
      
      if (timeUntil < 0) {
        // Overdue
        highRiskCount++;
      } else if (timeUntil < threeDays) {
        // Due in 3 days
        highRiskCount++;
      } else if (timeUntil < oneWeek) {
        // Due in a week
        mediumRiskCount++;
      }
    }

    // Create insight if there are high-risk deadlines
    if (highRiskCount > 0) {
      await ctx.db.insert("aiInsights", {
        userId: args.userId,
        type: "deadline_risk",
        priority: "high",
        title: `${highRiskCount} high-risk deadline${highRiskCount > 1 ? 's' : ''}`,
        description: `You have ${highRiskCount} deadline${highRiskCount > 1 ? 's' : ''} due within 3 days or overdue. Immediate attention required.`,
        actionable: true,
        actionUrl: "/calendar?filter=deadlines",
        actionLabel: "View Deadlines",
        metadata: { count: highRiskCount },
        dismissed: false,
        createdAt: Date.now(),
        expiresAt: now + (24 * 60 * 60 * 1000), // Expires in 24 hours
      });
    }

    return { highRiskCount, mediumRiskCount };
  },
});

/**
 * Generate unbilled time insights
 */
export const generateUnbilledTimeInsights = mutation({
  args: {
    userId: v.string(),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId || args.userId !== userId) {
      throw new Error("Forbidden");
    }

    // Get pending suggestions
    const suggestions = await ctx.db
      .query("aiActivityLog")
      .withIndex("by_user_status", (q) =>
        q.eq("userId", args.userId).eq("status", "pending")
      )
      .collect();

    if (suggestions.length === 0) return;

    const totalHours = suggestions.reduce(
      (sum, s) => sum + (s.suggestedTimeEntry?.duration || 0),
      0
    );
    const totalValue = suggestions.reduce(
      (sum, s) => sum + (s.suggestedTimeEntry?.estimatedValue || 0),
      0
    );

    if (totalValue > 1000) {
      await ctx.db.insert("aiInsights", {
        userId: args.userId,
        type: "time_loss",
        priority: "high",
        title: `$${totalValue.toFixed(0)} in unbilled time detected`,
        description: `AI detected ${totalHours.toFixed(1)} hours (${suggestions.length} activities) worth approximately $${totalValue.toFixed(0)} that haven't been logged.`,
        actionable: true,
        actionUrl: "/billing",
        actionLabel: "Review & Log Time",
        metadata: { hours: totalHours, value: totalValue, count: suggestions.length },
        dismissed: false,
        createdAt: Date.now(),
      });
    }
  },
});
