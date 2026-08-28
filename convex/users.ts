import { v } from "convex/values";
import { query, internalQuery } from "./_generated/server";
import { requireStaff, getAuthUserId } from "./auth";

export const getById = query({
  args: { id: v.id("users") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    const user = await ctx.db.get(args.id);
    if (!user) return null;

    const caller = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", userId))
      .first();
    if (!caller) return null;

    // Only return if caller owns this record
    if (caller._id !== args.id) return null;

    return user;
  },
});

export const getByClerkId = query({
  args: { clerkId: v.string() },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    // Only allow querying your own clerk ID
    if (args.clerkId !== userId) return null;

    return await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
      .first();
  },
});

export const listAllUsers = internalQuery({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("users").collect();
  },
});
