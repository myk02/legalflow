import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getAuthUserId } from "./auth";

// Get all favorites for current user
export const list = query({
  args: {
    entityType: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    let favoritesQuery = ctx.db
      .query("favorites")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc");

    const favorites = await favoritesQuery.collect();

    // Filter by entity type if provided
    if (args.entityType) {
      return favorites.filter((f) => f.entityType === args.entityType);
    }

    return favorites;
  },
});

// Check if an entity is favorited
export const isFavorite = query({
  args: {
    entityType: v.string(),
    entityId: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return false;

    const favorite = await ctx.db
      .query("favorites")
      .withIndex("by_user_entity", (q) =>
        q.eq("userId", userId).eq("entityType", args.entityType).eq("entityId", args.entityId)
      )
      .first();

    return favorite !== null;
  },
});

// Toggle favorite (add or remove)
export const toggle = mutation({
  args: {
    entityType: v.string(),
    entityId: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    // Check if already favorited
    const existing = await ctx.db
      .query("favorites")
      .withIndex("by_user_entity", (q) =>
        q.eq("userId", userId).eq("entityType", args.entityType).eq("entityId", args.entityId)
      )
      .first();

    if (existing) {
      // Remove favorite
      await ctx.db.delete(existing._id);
      return { action: "removed", isFavorite: false };
    } else {
      // Add favorite
      await ctx.db.insert("favorites", {
        userId,
        entityType: args.entityType,
        entityId: args.entityId,
        addedAt: Date.now(),
      });
      return { action: "added", isFavorite: true };
    }
  },
});

// Get favorites with entity details
export const listWithDetails = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const favorites = await ctx.db
      .query("favorites")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .take(50);

    // Fetch entity details for each favorite
    const favoritesWithDetails = await Promise.all(
      favorites.map(async (fav) => {
        let entity = null;
        let title = "Unknown";
        let subtitle = "";

        try {
          if (fav.entityType === "matter") {
            entity = await ctx.db.get(fav.entityId as any);
            if (entity) {
              title = (entity as any).title || (entity as any).caseNumber || "Untitled Matter";
              subtitle = (entity as any).status || "";
            }
          } else if (fav.entityType === "client") {
            entity = await ctx.db.get(fav.entityId as any);
            if (entity) {
              title = (entity as any).name || "Untitled Client";
              subtitle = (entity as any).email || "";
            }
          } else if (fav.entityType === "document") {
            entity = await ctx.db.get(fav.entityId as any);
            if (entity) {
              title = (entity as any).name || (entity as any).title || "Untitled Document";
              subtitle = (entity as any).type || "";
            }
          }
        } catch (error) {
          console.error(`Error fetching ${fav.entityType} ${fav.entityId}:`, error);
        }

        return {
          ...fav,
          title,
          subtitle,
          exists: entity !== null,
        };
      })
    );

    // Filter out deleted entities
    return favoritesWithDetails.filter((f) => f.exists);
  },
});
