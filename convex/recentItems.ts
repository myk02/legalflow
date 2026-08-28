import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getAuthUserId } from "./auth";

// Get recent items for current user
export const list = query({
  args: {
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const limit = args.limit || 10;

    const recentItems = await ctx.db
      .query("recentItems")
      .withIndex("by_user_viewed", (q) => q.eq("userId", userId))
      .order("desc")
      .take(limit);

    return recentItems;
  },
});

// Track a viewed item
export const track = mutation({
  args: {
    entityType: v.string(),
    entityId: v.string(),
    entityTitle: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    // Check if this item was already viewed recently
    const existing = await ctx.db
      .query("recentItems")
      .withIndex("by_user_entity", (q) =>
        q.eq("userId", userId).eq("entityType", args.entityType).eq("entityId", args.entityId)
      )
      .first();

    if (existing) {
      // Update the viewed timestamp
      await ctx.db.patch(existing._id, {
        viewedAt: Date.now(),
        entityTitle: args.entityTitle, // Update title in case it changed
      });
    } else {
      // Create new recent item
      await ctx.db.insert("recentItems", {
        userId,
        entityType: args.entityType,
        entityId: args.entityId,
        entityTitle: args.entityTitle,
        viewedAt: Date.now(),
      });

      // Keep only the most recent 50 items per user
      const allRecentItems = await ctx.db
        .query("recentItems")
        .withIndex("by_user_viewed", (q) => q.eq("userId", userId))
        .order("desc")
        .collect();

      if (allRecentItems.length > 50) {
        // Delete the oldest items
        const itemsToDelete = allRecentItems.slice(50);
        await Promise.all(itemsToDelete.map((item) => ctx.db.delete(item._id)));
      }
    }

    return { success: true };
  },
});

// Clear all recent items for current user
export const clear = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const recentItems = await ctx.db
      .query("recentItems")
      .withIndex("by_user_viewed", (q) => q.eq("userId", userId))
      .collect();

    await Promise.all(recentItems.map((item) => ctx.db.delete(item._id)));

    return { success: true, deletedCount: recentItems.length };
  },
});
