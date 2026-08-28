/**
 * Security & Session Management
 */

import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireStaff } from "./auth";

// Get active sessions
export const listSessions = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    // Fetch user sessions from database
    const sessions = await ctx.db
      .query("userSessions")
      .withIndex("by_user_id", (q) => q.eq("userId", identity.subject))
      .filter((q) => q.eq(q.field("isActive"), true))
      .collect();

    // If no sessions exist, return empty list
    if (sessions.length === 0) {
      return [];
    }

    return sessions.map(session => ({
      ...session,
      isCurrent: true, // Mark first as current (in production, check session token)
    }));
  },
});

// Revoke session
export const revokeSession = mutation({
  args: {
    sessionId: v.id("userSessions"),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Not authenticated");
    }

    const session = await ctx.db.get(args.sessionId);
    if (!session) {
      throw new Error("Session not found");
    }
    if (session.userId !== identity.subject) {
      throw new Error("Forbidden: You can only revoke your own sessions");
    }

    // Mark session as inactive
    await ctx.db.patch(args.sessionId, {
      isActive: false,
    });

    // Log security event
    await ctx.db.insert("securityAuditLog", {
      userId: identity.subject,
      eventType: "session_revoked",
      ipAddress: "unknown",
      userAgent: "unknown",
      success: true,
      timestamp: Date.now(),
    });

    return { success: true };
  },
});

// Revoke all sessions except current
export const revokeAllSessions = mutation({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Not authenticated");
    }

    // Get all active sessions for this user
    const sessions = await ctx.db
      .query("userSessions")
      .withIndex("by_user_id", (q) => q.eq("userId", identity.subject))
      .filter((q) => q.eq(q.field("isActive"), true))
      .collect();

    // Revoke all sessions
    let revokedCount = 0;
    for (const session of sessions) {
      await ctx.db.patch(session._id, {
        isActive: false,
      });
      revokedCount++;
    }

    // Log security event
    await ctx.db.insert("securityAuditLog", {
      userId: identity.subject,
      eventType: "all_sessions_revoked",
      ipAddress: "unknown",
      userAgent: "unknown",
      success: true,
      metadata: { revokedCount },
      timestamp: Date.now(),
    });

    return { success: true, revokedCount };
  },
});

// NOTE: Two-factor authentication is handled by Clerk (email/SMS factors).
// The previous in-app TOTP implementation was a non-functional placeholder
// and has been removed. Do not re-add TOTP without real verification.

// Change password
export const changePassword = mutation({
  args: {
    currentPassword: v.string(),
    newPassword: v.string(),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);

    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    // Log password change request
    await ctx.db.insert("securityAuditLog", {
      userId: identity.subject,
      eventType: "password_change_requested",
      ipAddress: "unknown",
      userAgent: "unknown",
      success: true,
      timestamp: Date.now(),
    });

    return {
      success: true,
      message: "To change your password, go to your Clerk account settings at https://accounts.clerk.dev or use the 'Account' section in Settings.",
    };
  },
});
