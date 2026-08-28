import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { Id } from "./_generated/dataModel";
import { getAuthUserId } from "./auth";

// Get user preferences (favorites, recent items, pinned items)
export const get = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    const prefs = await ctx.db
      .query("userPreferences")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    return prefs;
  },
});

// Add item to favorites
export const addFavorite = mutation({
  args: {
    itemType: v.string(), // "matter", "client", "document"
    itemId: v.string(),
    itemTitle: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const prefs = await ctx.db
      .query("userPreferences")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    const favorite = {
      itemType: args.itemType,
      itemId: args.itemId,
      itemTitle: args.itemTitle,
      addedAt: Date.now(),
    };

    if (!prefs) {
      // Create new preferences
      await ctx.db.insert("userPreferences", {
        userId: userId,
        favorites: [favorite],
        recentItems: [],
        pinnedItems: [],
        sidebarCollapsed: false,
        updatedAt: Date.now(),
      });
    } else {
      // Update existing preferences
      const favorites = prefs.favorites || [];
      
      // Check if already favorited
      const exists = favorites.some(
        (f) => f.itemType === args.itemType && f.itemId === args.itemId
      );

      if (!exists) {
        await ctx.db.patch(prefs._id, {
          favorites: [...favorites, favorite],
          updatedAt: Date.now(),
        });
      }
    }

    return { success: true };
  },
});

// Remove item from favorites
export const removeFavorite = mutation({
  args: {
    itemType: v.string(),
    itemId: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const prefs = await ctx.db
      .query("userPreferences")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (prefs) {
      const favorites = (prefs.favorites || []).filter(
        (f) => !(f.itemType === args.itemType && f.itemId === args.itemId)
      );

      await ctx.db.patch(prefs._id, {
        favorites,
        updatedAt: Date.now(),
      });
    }

    return { success: true };
  },
});

// Track recently accessed item
export const trackRecentItem = mutation({
  args: {
    itemType: v.string(),
    itemId: v.string(),
    itemTitle: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const prefs = await ctx.db
      .query("userPreferences")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    const recentItem = {
      itemType: args.itemType,
      itemId: args.itemId,
      itemTitle: args.itemTitle,
      accessedAt: Date.now(),
    };

    if (!prefs) {
      // Create new preferences
      await ctx.db.insert("userPreferences", {
        userId: userId,
        favorites: [],
        recentItems: [recentItem],
        pinnedItems: [],
        sidebarCollapsed: false,
        updatedAt: Date.now(),
      });
    } else {
      // Update existing preferences
      let recentItems = prefs.recentItems || [];
      
      // Remove if already exists
      recentItems = recentItems.filter(
        (r) => !(r.itemType === args.itemType && r.itemId === args.itemId)
      );

      // Add to front and limit to 10 items
      recentItems = [recentItem, ...recentItems].slice(0, 10);

      await ctx.db.patch(prefs._id, {
        recentItems,
        updatedAt: Date.now(),
      });
    }

    return { success: true };
  },
});

// Toggle sidebar collapsed state
export const toggleSidebar = mutation({
  args: {
    collapsed: v.boolean(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const prefs = await ctx.db
      .query("userPreferences")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (!prefs) {
      await ctx.db.insert("userPreferences", {
        userId: userId,
        favorites: [],
        recentItems: [],
        pinnedItems: [],
        sidebarCollapsed: args.collapsed,
        updatedAt: Date.now(),
      });
    } else {
      await ctx.db.patch(prefs._id, {
        sidebarCollapsed: args.collapsed,
        updatedAt: Date.now(),
      });
    }

    return { success: true };
  },
});
