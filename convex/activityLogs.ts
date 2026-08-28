import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireStaff, getAuthUserId } from "./auth";

// Log an activity
export const logActivity = mutation({
  args: {
    sessionId: v.string(),
    activityType: v.union(
      v.literal("page_view"),
      v.literal("data_create"),
      v.literal("data_update"),
      v.literal("data_delete"),
      v.literal("action"),
      v.literal("search"),
      v.literal("filter")
    ),
    entityType: v.optional(v.string()),
    entityId: v.optional(v.string()),
    entityName: v.optional(v.string()),
    page: v.string(),
    action: v.string(),
    metadata: v.optional(v.any()),
    duration: v.optional(v.number()),
    userId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthorized");
    const { userId: _ignored, ...cleanArgs } = args;
    const activityId = await ctx.db.insert("activityLogs", {
      ...cleanArgs,
      userId,
      timestamp: Date.now(),
    });
    return activityId;
  },
});

// Get recent activities for the authenticated user
export const getRecentActivities = query({
  args: {
    limit: v.optional(v.number()),
    timeRange: v.optional(v.number()), // milliseconds
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthorized");
    const limit = args.limit ?? 50;
    const timeRange = args.timeRange ?? 24 * 60 * 60 * 1000; // 24 hours default
    const cutoffTime = Date.now() - timeRange;

    const activities = await ctx.db
      .query("activityLogs")
      .withIndex("by_user_and_timestamp", (q) =>
        q.eq("userId", userId).gt("timestamp", cutoffTime)
      )
      .order("desc")
      .take(limit);

    return activities;
  },
});

// Get live activity stream (last 10 minutes)
export const getLiveActivityStream = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthorized");
    const tenMinutesAgo = Date.now() - 10 * 60 * 1000;

    const activities = await ctx.db
      .query("activityLogs")
      .withIndex("by_user_and_timestamp", (q) =>
        q.eq("userId", userId).gt("timestamp", tenMinutesAgo)
      )
      .order("desc")
      .take(20);

    return activities;
  },
});

// Get activity analytics for the authenticated user
export const getActivityAnalytics = query({
  args: {
    timeRange: v.optional(v.number()), // milliseconds
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthorized");
    const timeRange = args.timeRange ?? 24 * 60 * 60 * 1000; // 24 hours default
    const cutoffTime = Date.now() - timeRange;

    const activities = await ctx.db
      .query("activityLogs")
      .withIndex("by_user_and_timestamp", (q) =>
        q.eq("userId", userId).gt("timestamp", cutoffTime)
      )
      .collect();

    // Calculate metrics
    const totalActions = activities.length;
    const pageViews = activities.filter(a => a.activityType === "page_view").length;
    const dataChanges = activities.filter(a => 
      ["data_create", "data_update", "data_delete"].includes(a.activityType)
    ).length;

    // Most active pages
    const pageActivityMap = new Map<string, number>();
    activities.forEach(a => {
      const page = a.page ?? '';
      pageActivityMap.set(page, (pageActivityMap.get(page) || 0) + 1);
    });
    const mostActivePages = Array.from(pageActivityMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({ name, count }));

    // Most common actions
    const actionMap = new Map<string, number>();
    activities.forEach(a => {
      const action = a.action ?? '';
      actionMap.set(action, (actionMap.get(action) || 0) + 1);
    });
    const mostCommonActions = Array.from(actionMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({ name, count }));

    // Calculate average session duration
    const pageViewsWithDuration = activities.filter(
      a => a.activityType === "page_view" && a.duration
    );
    const averageSessionDuration = pageViewsWithDuration.length > 0
      ? pageViewsWithDuration.reduce((sum, a) => sum + (a.duration || 0), 0) / pageViewsWithDuration.length
      : 0;

    return {
      totalActions,
      pageViews,
      dataChanges,
      mostActivePages,
      mostCommonActions,
      averageSessionDuration: Math.round(averageSessionDuration / 1000), // Convert to seconds
      timeRange,
    };
  },
});

// Clean up old activities (run periodically)
export const cleanupOldActivities = mutation({
  args: {
    olderThanDays: v.number(),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const cutoffTime = Date.now() - args.olderThanDays * 24 * 60 * 60 * 1000;

    const oldActivities = await ctx.db
      .query("activityLogs")
      .withIndex("by_timestamp")
      .filter((q) =>
        q.and(q.lt(q.field("timestamp"), cutoffTime), q.eq(q.field("userId"), userId!)),
      )
      .collect();

    for (const activity of oldActivities) {
      await ctx.db.delete(activity._id);
    }

    return { deleted: oldActivities.length };
  },
});
