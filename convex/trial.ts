import { mutation, query, internalMutation } from "./_generated/server";
import { v } from "convex/values";
import { evaluateAccess } from "./accessPolicy";

/**
 * Initialize trial for a new user (called after Clerk authentication)
 * NOTE: This function does NOT require authentication since it's used during user onboarding
 */
export const initializeTrial = mutation({
  args: {
    clerkId: v.string(),
    email: v.string(),
    name: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    if (args.clerkId !== identity.subject) throw new Error("clerkId mismatch");

    // Portal clients are provisioned through the clients table, never as
    // staff users with trials.
    const clientEmail = (args.email || identity.email || "").trim().toLowerCase();
    if (clientEmail) {
      const portalClient = await ctx.db
        .query("clients")
        .withIndex("by_email", (q) => q.eq("email", clientEmail))
        .first();
      if (portalClient && portalClient.portalAccess) {
        throw new Error("Portal accounts cannot start a firm trial");
      }
    }

    // Check if user already exists
    const existingUser = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
      .first();
    
    if (existingUser) {
      return { alreadyExists: true, user: existingUser };
    }
    
    // Create new user with trial
    const now = Date.now(); // SERVER TIMESTAMP
    const trialDurationMs = 14 * 24 * 60 * 60 * 1000; // 14 days in milliseconds
    const trialEndDate = now + trialDurationMs;
    
    
    const userId = await ctx.db.insert("users", {
      clerkId: args.clerkId,
      email: args.email,
      name: args.name,
      
      trialStartDate: now,
      trialEndDate: trialEndDate,
      trialStatus: "active",
      
      subscriptionStatus: "none",
      gracePeriodDays: 3,
      
      createdAt: now,
      updatedAt: now,
    });
    
    
    // Log event
    await ctx.db.insert("subscriptionEvents", {
      userId,
      eventType: "trial_started",
      eventData: {},
      timestamp: now,
    });
    
    return { 
      userId, 
      trialEndDate,
      message: "Trial started successfully" 
    };
  },
});

/**
 * Get trial status for the current user
 * Returns live countdown data and access permissions
 * NOTE: This function does NOT require authentication since it's used during trial check
 */
export const getTrialStatus = query({
  args: { clerkId: v.string() },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    if (args.clerkId !== identity.subject) throw new Error("clerkId mismatch");
    
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
      .first();
    
    if (!user) {
      return null;
    }
    
    
    const now = Date.now(); // SERVER TIMESTAMP
    
    // Enforce a strict 14-day trial even if legacy records have a longer trialEndDate.
    const TRIAL_DURATION_MS = 14 * 24 * 60 * 60 * 1000;
    const effectiveTrialEndDate = Math.min(user.trialEndDate, user.trialStartDate + TRIAL_DURATION_MS);

    // Calculate time remaining in MILLISECONDS (for precise countdown)
    const timeRemainingMs = Math.max(0, effectiveTrialEndDate - now);
    
    // Calculate days, hours, minutes, seconds
    const days = Math.floor(timeRemainingMs / (24 * 60 * 60 * 1000));
    const hours = Math.floor((timeRemainingMs % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
    const minutes = Math.floor((timeRemainingMs % (60 * 60 * 1000)) / (60 * 1000));
    const seconds = Math.floor((timeRemainingMs % (60 * 1000)) / 1000);
    
    const decision = evaluateAccess(user, now);

    // Note: We don't update trial status here because queries are read-only
    // The trial status will be updated when the user subscribes or via a scheduled function

    return {
      userId: user._id,
      trialStartDate: user.trialStartDate,
      trialEndDate: effectiveTrialEndDate,

      // Countdown data
      timeRemainingMs,
      days,
      hours,
      minutes,
      seconds,

      // Status flags
      isTrialActive: decision.isTrialActive,
      hasActiveSubscription: decision.hasActiveSubscription,
      subscriptionStatus: user.subscriptionStatus,
      subscriptionPlan: user.subscriptionPlan,
      subscriptionEndDate: decision.hasActiveSubscription ? (user.subscriptionEndDate ?? null) : null,
      lastPaymentReference: user.lastPaymentReference,

      // Access control (single source of truth)
      hasAccess: decision.hasAccess,
      accessReason: decision.reason,
      inGracePeriod: decision.inGracePeriod,
      gracePeriodEndDate: decision.gracePeriodEndDate,
      shouldShowPaymentPrompt: !decision.hasAccess,
      blockedAccess: !decision.hasAccess,
    };
  },
});

/**
 * Cancel subscription
 */
export const cancelSubscription = mutation({
  args: {
    clerkId: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    if (args.clerkId !== identity.subject) throw new Error("clerkId mismatch");
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
      .first();
    
    if (!user) {
      throw new Error("User not found");
    }
    
    if (user.subscriptionStatus !== "active") {
      throw new Error("No active subscription to cancel");
    }
    
    const now = Date.now();

    // Cancel at period end: keep subscriptionEndDate so the customer keeps
    // access until the end of what they already paid for (evaluateAccess
    // treats "cancelled" with remaining paid time as subscribed).
    const endDate = user.subscriptionEndDate && user.subscriptionEndDate > now ? user.subscriptionEndDate : now;
    await ctx.db.patch(user._id, {
      subscriptionStatus: "cancelled",
      subscriptionEndDate: endDate,
      updatedAt: now,
    });
    
    // Log event
    await ctx.db.insert("subscriptionEvents", {
      userId: user._id,
      eventType: "subscription_cancelled",
      eventData: {},
      timestamp: now,
    });
    
    return { success: true, message: "Subscription cancelled" };
  },
});

/**
 * Extend trial for a user — internal only (support/dev tooling via dashboard).
 * Previously a public mutation any authenticated user could call with
 * arbitrary extraDays, which allowed unlimited self-service paywall bypass.
 */
export const extendTrial = internalMutation({
  args: {
    clerkId: v.string(),
    extraDays: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
      .first();

    if (!user) {
      throw new Error("User not found. Initialize a trial first.");
    }

    // Cap extensions to a sane maximum.
    const now = Date.now();
    const days = Math.min(Math.max(1, args.extraDays ?? 14), 30);
    const extensionMs = days * 24 * 60 * 60 * 1000;
    const newTrialEndDate = now + extensionMs;

    await ctx.db.patch(user._id, {
      trialStartDate: now,
      trialEndDate: newTrialEndDate,
      trialStatus: "active",
      updatedAt: now,
    });

    await ctx.db.insert("subscriptionEvents", {
      userId: user._id,
      eventType: "trial_extended",
      eventData: { extraDays: days, newTrialEndDate },
      timestamp: now,
    });

    return {
      success: true,
      trialEndDate: newTrialEndDate,
      message: `Trial extended by ${days} days`,
    };
  },
});

/**
 * Check if user has access to the application
 * NOTE: This function does NOT require staff authentication since it's used for access control
 */
export const checkAccess = query({
  args: { clerkId: v.string() },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    if (args.clerkId !== identity.subject) throw new Error("clerkId mismatch");
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
      .first();
    
    if (!user) {
      return { hasAccess: false, reason: "user_not_found" };
    }
    
    const now = Date.now();
    
    const { evaluateAccess } = await import("./accessPolicy");
    const decision = evaluateAccess(user, now);

    return {
      hasAccess: decision.hasAccess,
      reason: decision.reason,
      inGracePeriod: decision.inGracePeriod,
      trialEndDate: decision.trialEndDate,
      gracePeriodEndDate: decision.gracePeriodEndDate,
    };
  },
});
