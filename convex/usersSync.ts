import { internalMutation } from "./_generated/server";
import { v } from "convex/values";

/**
 * Server-side provisioning triggered by Clerk webhooks. Creates the users
 * record with a standard trial the moment someone signs up, so the client-side
 * TrialGuard path becomes a fallback rather than the primary mechanism.
 */
export const upsertClerkUser = internalMutation({
  args: {
    clerkId: v.string(),
    email: v.string(),
    name: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
      .first();

    if (existing) {
      const updates: Record<string, unknown> = { updatedAt: Date.now() };
      if (args.email && args.email !== existing.email) updates.email = args.email;
      if (args.name && args.name !== existing.name) updates.name = args.name;
      await ctx.db.patch(existing._id, updates);
      return existing._id;
    }

    // Portal clients are provisioned through the clients table, never as
    // staff users with trials. Mirrors the guard in trial.initializeTrial —
    // without it, a portal client signing up via Clerk would be granted a
    // staff users record and full trial access.
    const clientEmail = (args.email || "").trim().toLowerCase();
    if (clientEmail) {
      const portalClient = await ctx.db
        .query("clients")
        .withIndex("by_email", (q) => q.eq("email", clientEmail))
        .filter((q) => q.eq(q.field("portalAccess"), true))
        .first();
      if (portalClient) {
        throw new Error("Portal accounts cannot be provisioned as staff users");
      }
    }

    const now = Date.now();
    const trialDurationMs = 14 * 24 * 60 * 60 * 1000;

    return await ctx.db.insert("users", {
      clerkId: args.clerkId,
      email: args.email,
      name: args.name ?? "New User",
      trialStartDate: now,
      trialEndDate: now + trialDurationMs,
      trialStatus: "active",
      subscriptionStatus: "none",
      gracePeriodDays: 3,
      createdAt: now,
      updatedAt: now,
    });
  },
});

/**
 * Deactivate the local user record when the Clerk account is deleted.
 * Owned business data is preserved; requireStaff/requireActiveStaff reject
 * deactivated users so a deleted Clerk account can no longer act.
 */
export const deactivateClerkUser = internalMutation({
  args: {
    clerkId: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
      .first();
    if (!user) return null;

    const now = Date.now();
    await ctx.db.patch(user._id, {
      deactivatedAt: now,
      subscriptionStatus: "deactivated",
      updatedAt: now,
    });

    // Revoke any locally tracked sessions.
    const sessions = await ctx.db
      .query("userSessions")
      .withIndex("by_user_id", (q) => q.eq("userId", args.clerkId))
      .collect();
    for (const session of sessions) {
      if (session.isActive) {
        await ctx.db.patch(session._id, { isActive: false });
      }
    }

    return user._id;
  },
});
