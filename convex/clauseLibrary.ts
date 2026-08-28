import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getAuthUserId, requireStaff } from "./auth";

// List all clauses (filtered by user)
export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    return await ctx.db.query("clauseLibrary").withIndex("by_user", (q) => q.eq("userId", userId!)).order("desc").collect();
  },
});

// Get clause by ID
export const getById = query({
  args: { id: v.id("clauseLibrary") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const clause = await ctx.db.get(args.id);
    if (!clause || clause.userId !== userId) {
      return null;
    }
    return clause;
  },
});

// Get clauses by category
export const getByCategory = query({
  args: { category: v.string() },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    return await ctx.db
      .query("clauseLibrary")
      .withIndex("by_user", (q) => q.eq("userId", userId!))
      .filter((q) => q.eq(q.field("category"), args.category))
      .collect();
  },
});

// Search clauses
export const search = query({
  args: { query: v.string() },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const clauses = await ctx.db.query("clauseLibrary").withIndex("by_user", (q) => q.eq("userId", userId!)).collect();
    const lowerQuery = args.query.toLowerCase();
    return clauses.filter(
      (clause) =>
        (clause.title?.toLowerCase().includes(lowerQuery) ?? false) ||
        (clause.content?.toLowerCase().includes(lowerQuery) ?? false) ||
        clause.tags.some((tag) => tag.toLowerCase().includes(lowerQuery))
    );
  },
});

// Create new clause
export const create = mutation({
  args: {
    title: v.string(),
    content: v.string(),
    category: v.string(),
    practiceArea: v.string(),
    tags: v.array(v.string()),
    jurisdiction: v.string(),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const clauseId = await ctx.db.insert("clauseLibrary", {
      userId: userId!,
      ...args,
      createdBy: userId!,
      createdDate: Date.now(),
      usageCount: 0,
    });
    return clauseId;
  },
});

// Update clause
export const update = mutation({
  args: {
    id: v.id("clauseLibrary"),
    title: v.optional(v.string()),
    content: v.optional(v.string()),
    category: v.optional(v.string()),
    tags: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const { id, ...updates } = args;
    const clause = await ctx.db.get(id);
    if (!clause || clause.userId !== userId) {
      throw new Error("Not authorized to update this clause");
    }
    await ctx.db.patch(id, updates);
  },
});

// Increment usage count
export const incrementUsage = mutation({
  args: { id: v.id("clauseLibrary") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const clause = await ctx.db.get(args.id);
    if (!clause || clause.userId !== userId) {
      throw new Error("Not authorized to update this clause");
    }
    await ctx.db.patch(args.id, {
      usageCount: clause.usageCount + 1,
    });
  },
});

// Delete clause
export const remove = mutation({
  args: { id: v.id("clauseLibrary") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const clause = await ctx.db.get(args.id);
    if (!clause || clause.userId !== userId) {
      throw new Error("Not authorized to delete this clause");
    }
    await ctx.db.delete(args.id);
  },
});
