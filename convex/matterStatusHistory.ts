import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { api } from "./_generated/api";
import { emailConfig } from "./email/config";
import { requireStaff, getAuthUserId } from "./auth";

// Log a status change and optionally notify team
export const logStatusChange = mutation({
  args: {
    matterId: v.id("matters"),
    fromStatus: v.optional(v.string()),
    toStatus: v.string(),
    reason: v.optional(v.string()),
    notifyTeam: v.boolean(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const userId = identity.subject;

    const matter = await ctx.db.get(args.matterId);
    if (!matter || matter.userId !== userId) {
      throw new Error("Not authorized to log history for this matter");
    }

    const historyId = await ctx.db.insert("matterStatusHistory", {
      userId,
      matterId: args.matterId,
      previousStatus: args.fromStatus ?? matter.status ?? "",
      newStatus: args.toStatus,
      changedBy: identity.subject,
      changedAt: Date.now(),
      notes: args.reason,
    });

    // Send notification to team if requested
    if (args.notifyTeam) {
      const matter = await ctx.db.get(args.matterId);
      if (matter) {
        const client = await ctx.db.get(matter.clientId);

        await ctx.scheduler.runAfter(0, api.email.actions.sendCaseStatusUpdate, {
          to: identity.email || "",
          caseName: matter.title,
          newStatus: args.toStatus,
          clientName: client?.name,
          updateNotes: args.reason,
        });
      }
    }

    return historyId;
  },
});

// Get status history for a matter
export const getByMatter = query({
  args: { matterId: v.id("matters") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const matter = await ctx.db.get(args.matterId);
    if (!matter || matter.userId !== userId) {
      return [];
    }
    return await ctx.db
      .query("matterStatusHistory")
      .withIndex("by_matter", (q) => q.eq("matterId", args.matterId))
      .order("desc")
      .collect();
  },
});

// Get recent status changes across the caller's matters
export const getRecent = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const limit = args.limit ?? 50;
    return await ctx.db
      .query("matterStatusHistory")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .take(limit);
  },
});
