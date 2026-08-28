import { v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";

/**
 * Internal helpers used by the e-signature email workflow actions.
 * Kept separate from the public API to keep audit-trail mutations
 * safe (only callable from our own actions, not from clients).
 */

export const getSignatureRequestById = internalQuery({
  args: { requestId: v.id("signatureRequests") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.requestId);
  },
});

export const getWorkflowEmailContext = internalQuery({
  args: { requestId: v.id("signatureRequests") },
  handler: async (ctx, args) => {
    const request = await ctx.db.get(args.requestId);
    if (!request) return null;

    const settings = await ctx.db
      .query("settings")
      .withIndex("by_user", (q) => q.eq("userId", request.userId))
      .first();

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", request.userId))
      .first();

    let matterTitle: string | undefined;
    if (request.matterId) {
      const matter = await ctx.db.get(request.matterId);
      matterTitle = matter?.title;
    }

    return {
      request,
      firmName: settings?.firmName,
      firmEmail: settings?.firmEmail,
      ownerName: user?.name,
      ownerEmail: user?.email ?? settings?.firmEmail,
      matterTitle,
    };
  },
});

export const recordEmailSent = internalMutation({
  args: {
    requestId: v.id("signatureRequests"),
    emailId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const request = await ctx.db.get(args.requestId);
    if (!request) return;
    await ctx.db.patch(args.requestId, {
      auditTrail: [
        ...(request.auditTrail || []),
        {
          event: "request_email_sent",
          timestamp: Date.now(),
          ...(args.emailId ? { emailId: args.emailId } : {}),
        },
      ],
    });
  },
});

export const recordReminderSent = internalMutation({
  args: {
    requestId: v.id("signatureRequests"),
  },
  handler: async (ctx, args) => {
    const request = await ctx.db.get(args.requestId);
    if (!request) return;
    const now = Date.now();
    await ctx.db.patch(args.requestId, {
      reminderSentAt: now,
      auditTrail: [
        ...(request.auditTrail || []),
        { event: "reminder_sent", timestamp: now },
      ],
    });
  },
});

export const getDocumentForSeal = internalQuery({
  args: { documentId: v.id("documents") },
  handler: async (ctx, args) => {
    const doc = await ctx.db.get(args.documentId);
    if (!doc) return { generatedContent: undefined, storageId: undefined, storageUrl: undefined };
    return {
      generatedContent: doc.generatedContent,
      storageId: doc.storageId,
      storageUrl: doc.storageUrl,
    };
  },
});

export const recordSealed = internalMutation({
  args: {
    requestId: v.id("signatureRequests"),
    documentHash: v.union(v.string(), v.null()),
  },
  handler: async (ctx, args) => {
    const request = await ctx.db.get(args.requestId);
    if (!request || request.documentHash) return;
    const now = Date.now();
    await ctx.db.patch(args.requestId, {
      documentHash: args.documentHash ?? undefined,
      auditTrail: [
        ...(request.auditTrail || []),
        {
          event: "document_sealed",
          timestamp: now,
          details: args.documentHash
            ? `SHA-256 ${args.documentHash}`
            : "content unavailable — no hash recorded",
        },
      ],
    });
  },
});

export const recordVerification = internalMutation({
  args: {
    requestId: v.id("signatureRequests"),
    match: v.boolean(),
  },
  handler: async (ctx, args) => {
    const request = await ctx.db.get(args.requestId);
    if (!request) return;
    const now = Date.now();
    await ctx.db.patch(args.requestId, {
      lastVerifiedAt: now,
      lastIntegrityResult: args.match ? "match" : "mismatch",
      auditTrail: [
        ...(request.auditTrail || []),
        {
          event: "integrity_verified",
          timestamp: now,
          details: args.match
            ? `hash match — document unaltered since sealing (${request.documentHash})`
            : `MISMATCH — current content differs from sealed hash ${request.documentHash}`,
        },
      ],
    });
  },
});
