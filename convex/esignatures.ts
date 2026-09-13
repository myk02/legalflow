import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getAuthUserId, requireStaff } from "./auth";
import { Id } from "./_generated/dataModel";
import { internal } from "./_generated/api";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const signatureWorkflows = internal.email.signatureWorkflows;

function generateAccessToken(): string {
  const uuid =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return uuid.replace(/-/g, "");
}

export const list = query({
  args: {
    status: v.optional(
      v.union(
        v.literal("pending"),
        v.literal("sent"),
        v.literal("viewed"),
        v.literal("signed"),
        v.literal("declined"),
        v.literal("expired"),
      ),
    ),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    if (args.status) {
      return await ctx.db
        .query("signatureRequests")
        .withIndex("by_status", (q) => q.eq("status", args.status!))
        .filter((q) => q.eq(q.field("userId"), userId))
        .order("desc")
        .take(50);
    }

    return await ctx.db
      .query("signatureRequests")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .take(50);
  },
});

export const getById = query({
  args: { id: v.id("signatureRequests") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const request = await ctx.db.get(args.id);
    if (!request || request.userId !== userId) return null;
    return request;
  },
});

export const getByToken = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    if (!args.token || args.token.length < 8) return null;
    const request = await ctx.db
      .query("signatureRequests")
      .withIndex("by_token", (q) => q.eq("accessToken", args.token))
      .first();
    if (!request) return null;

    const settings = await ctx.db
      .query("settings")
      .withIndex("by_user", (q) => q.eq("userId", request.userId))
      .first();
    const owner = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", request.userId))
      .first();

    if (request.expiresAt && request.expiresAt < Date.now()) {
      return {
        ...request,
        status: "expired" as const,
        isExpired: true,
        senderFirm: settings?.firmName,
        senderName: owner?.name,
      };
    }
    return {
      ...request,
      isExpired: false,
      senderFirm: settings?.firmName,
      senderName: owner?.name,
    };
  },
});

/**
 * The document behind a signing link — token-gated so the signer can read
 * what they are agreeing to before signing.
 */
export const getDocumentForSigning = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    if (!args.token || args.token.length < 8) return null;
    const request = await ctx.db
      .query("signatureRequests")
      .withIndex("by_token", (q) => q.eq("accessToken", args.token))
      .first();
    if (!request) return null;

    const doc = await ctx.db.get(request.documentId);
    if (!doc) return null;
    return {
      fileName: doc.fileName ?? request.documentName,
      fileType: doc.fileType ?? "",
      storageUrl: doc.storageUrl ?? null,
      generatedContent: doc.generatedContent ?? null,
    };
  },
});

export const send = mutation({
  args: {
    documentId: v.id("documents"),
    documentName: v.string(),
    matterId: v.optional(v.id("matters")),
    clientId: v.optional(v.id("clients")),
    recipientName: v.string(),
    recipientEmail: v.string(),
    message: v.optional(v.string()),
    signingOrder: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    if (!args.recipientName.trim()) {
      throw new Error("Recipient name is required");
    }
    if (args.recipientName.length > 200) {
      throw new Error("Recipient name exceeds maximum length of 200 characters");
    }
    if (!EMAIL_REGEX.test(args.recipientEmail)) {
      throw new Error("Invalid recipient email address");
    }
    if (args.recipientEmail.length > 320) {
      throw new Error("Recipient email exceeds maximum length of 320 characters");
    }
    if (!args.documentName.trim()) {
      throw new Error("Document name is required");
    }
    if (args.message && args.message.length > 5000) {
      throw new Error("Message exceeds maximum length of 5000 characters");
    }

    const document = await ctx.db.get(args.documentId);
    if (!document) throw new Error("Document not found");
    if (document.userId && document.userId !== userId) {
      throw new Error("Forbidden: you do not own this document");
    }

    const accessToken = generateAccessToken();
    const now = Date.now();

    const requestId = await ctx.db.insert("signatureRequests", {
      userId,
      documentId: args.documentId,
      documentName: args.documentName,
      matterId: args.matterId,
      clientId: args.clientId,
      recipientName: args.recipientName.trim(),
      recipientEmail: args.recipientEmail.toLowerCase().trim(),
      message: args.message,
      signingOrder: args.signingOrder,
      status: "sent",
      sentAt: now,
      expiresAt: now + 30 * 24 * 60 * 60 * 1000,
      accessToken,
      auditTrail: [
        { event: "request_created", timestamp: now },
        { event: "request_sent", timestamp: now },
      ],
      createdAt: now,
    });

    // Schedule the signing invitation email to the recipient. We use
    // `runAfter(0, ...)` so the email is dispatched asynchronously and a
    // failure does not block the response to the firm user. The action
    // itself records whether the email was successfully delivered into
    // the request's audit trail.
    await ctx.scheduler.runAfter(
      0,
      signatureWorkflows.sendSignatureRequestEmail,
      { requestId },
    );

    // Seal the document: compute the SHA-256 hash of the exact content the
    // recipient will sign (tamper evidence for the completion certificate).
    await ctx.scheduler.runAfter(0, internal.esignatureIntegrity.sealDocument, {
      requestId,
    });

    return { requestId, accessToken };
  },
});

/**
 * Send an AI/template-generated document (generatedDocuments table) for
 * signature. The generated content is copied into a real `documents` row so
 * it flows through the standard signing pipeline and appears in Documents.
 */
export const sendGenerated = mutation({
  args: {
    generatedDocumentId: v.id("generatedDocuments"),
    documentName: v.optional(v.string()),
    matterId: v.optional(v.id("matters")),
    clientId: v.optional(v.id("clients")),
    recipientName: v.string(),
    recipientEmail: v.string(),
    message: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    if (!args.recipientName.trim()) throw new Error("Recipient name is required");
    if (!EMAIL_REGEX.test(args.recipientEmail)) throw new Error("Invalid recipient email address");
    if (args.message && args.message.length > 5000) {
      throw new Error("Message exceeds maximum length of 5000 characters");
    }

    const genDoc = await ctx.db.get(args.generatedDocumentId);
    if (!genDoc) throw new Error("Generated document not found");
    if (genDoc.userId !== userId) {
      throw new Error("Forbidden: you do not own this document");
    }

    const documentName =
      args.documentName?.trim() || genDoc.documentName || "Untitled document";
    const content = genDoc.generatedContent ?? "";

    // Copy into documents so it can be tracked, versioned and signed.
    const documentId = await ctx.db.insert("documents", {
      userId,
      matterId: args.matterId ?? genDoc.matterId,
      clientId: args.clientId ?? genDoc.clientId,
      fileName: `${documentName}.html`,
      fileType: "text/html",
      uploadedBy: "Generated",
      tags: ["generated", "e-signature"],
      storageId: undefined,
      storageUrl: undefined,
      uploadDate: Date.now(),
      version: 1,
      generatedContent: content,
    });

    const accessToken = generateAccessToken();
    const now = Date.now();

    const requestId = await ctx.db.insert("signatureRequests", {
      userId,
      documentId,
      documentName,
      matterId: args.matterId ?? genDoc.matterId,
      clientId: args.clientId ?? genDoc.clientId,
      recipientName: args.recipientName.trim(),
      recipientEmail: args.recipientEmail.toLowerCase().trim(),
      message: args.message,
      status: "sent",
      sentAt: now,
      expiresAt: now + 30 * 24 * 60 * 60 * 1000,
      accessToken,
      auditTrail: [
        { event: "request_created", timestamp: now },
        { event: "request_sent", timestamp: now },
        { event: "source_generated_document", timestamp: now },
      ],
      createdAt: now,
    });

    await ctx.scheduler.runAfter(
      0,
      signatureWorkflows.sendSignatureRequestEmail,
      { requestId },
    );

    await ctx.scheduler.runAfter(0, internal.esignatureIntegrity.sealDocument, {
      requestId,
    });

    return { requestId, accessToken, documentId };
  },
});

export const sendReminder = mutation({
  args: { id: v.id("signatureRequests") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const request = await ctx.db.get(args.id);
    if (!request) throw new Error("Signature request not found");
    if (request.userId !== userId) {
      throw new Error("Forbidden: you do not own this request");
    }
    if (request.status === "signed" || request.status === "declined" || request.status === "expired") {
      throw new Error("Cannot remind on a completed or closed request");
    }

    // Dispatch the reminder email asynchronously. The action also
    // records the reminder event into the audit trail.
    await ctx.scheduler.runAfter(
      0,
      signatureWorkflows.sendSignatureReminderEmail,
      { requestId: args.id },
    );
  },
});

export const cancel = mutation({
  args: { id: v.id("signatureRequests") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const request = await ctx.db.get(args.id);
    if (!request) throw new Error("Signature request not found");
    if (request.userId !== userId) {
      throw new Error("Forbidden: you do not own this request");
    }

    const now = Date.now();
    await ctx.db.patch(args.id, {
      status: "expired",
      auditTrail: [
        ...(request.auditTrail || []),
        { event: "request_cancelled", timestamp: now },
      ],
    });
  },
});

export const view = mutation({
  args: {
    token: v.string(),
    ipAddress: v.optional(v.string()),
    userAgent: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    if (!args.token) return null;
    const request = await ctx.db
      .query("signatureRequests")
      .withIndex("by_token", (q) => q.eq("accessToken", args.token))
      .first();
    if (!request) return null;
    if (request.status === "signed" || request.status === "declined" || request.status === "expired") {
      return request;
    }

    const now = Date.now();
    const nextStatus = request.status === "sent" ? "viewed" : request.status;
    const patch: Record<string, unknown> = {
      status: nextStatus,
      viewedAt: now,
      viewedIp: args.ipAddress,
      viewedUserAgent: args.userAgent,
      auditTrail: [
        ...(request.auditTrail || []),
        {
          event: "document_viewed",
          timestamp: now,
          ipAddress: args.ipAddress,
          userAgent: args.userAgent,
        },
      ],
    };
    await ctx.db.patch(request._id, patch);
    return { ...request, ...patch };
  },
});

export const sign = mutation({
  args: {
    token: v.string(),
    signatureData: v.string(),
    signerEmail: v.string(),
    ipAddress: v.optional(v.string()),
    userAgent: v.optional(v.string()),
    consentDisclosure: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    if (!args.token) throw new Error("Missing signature token");
    if (!args.signatureData || !args.signatureData.startsWith("data:image/")) {
      throw new Error("Invalid signature data");
    }
    if (!args.signerEmail || !EMAIL_REGEX.test(args.signerEmail)) {
      throw new Error("A valid signer email is required");
    }

    const request = await ctx.db
      .query("signatureRequests")
      .withIndex("by_token", (q) => q.eq("accessToken", args.token))
      .first();
    if (!request) throw new Error("Signature request not found");
    if (request.status === "signed") throw new Error("Already signed");
    if (request.status === "expired" || request.status === "declined") {
      throw new Error("Signature request is no longer active");
    }
    if (request.expiresAt && request.expiresAt < Date.now()) {
      await ctx.db.patch(request._id, {
        status: "expired",
        auditTrail: [
          ...(request.auditTrail || []),
          { event: "request_expired", timestamp: Date.now() },
        ],
      });
      throw new Error("Signature request has expired");
    }

    // Verify the signer's email matches the intended recipient
    if (request.recipientEmail.toLowerCase() !== args.signerEmail.toLowerCase()) {
      throw new Error(
        "This signature link was sent to a different email address. Please use the link sent to your email."
      );
    }

    // ESIGN §7001(c)(1)(B): the signer must affirmatively consent to conduct
    // the transaction electronically before the signature is applied.
    if (!args.consentDisclosure) {
      throw new Error(
        "Electronic signature consent is required. Please accept the disclosure before signing."
      );
    }
    if (args.consentDisclosure.length > 2000) {
      throw new Error("Consent disclosure exceeds maximum length of 2000 characters");
    }

    const now = Date.now();

    // Stamp the sealed document hash at the moment of signing so the
    // completion certificate attests to the exact content that was signed.
    await ctx.db.patch(request._id, {
      status: "signed",
      signatureData: args.signatureData,
      signedAt: now,
      signedIp: args.ipAddress,
      signedUserAgent: args.userAgent,
      signedDocumentHash: request.documentHash,
      consentCapturedAt: now,
      auditTrail: [
        ...(request.auditTrail || []),
        {
          event: "consent_captured",
          timestamp: now,
          details: args.consentDisclosure,
        },
        {
          event: "document_signed",
          timestamp: now,
          ipAddress: args.ipAddress,
          userAgent: args.userAgent,
          details: request.documentHash ? `document SHA-256 ${request.documentHash}` : undefined,
        },
      ],
    });

    // Notify the firm owner that the document was signed, and attach
    // the auto-generated completion certificate PDF.
    await ctx.scheduler.runAfter(
      0,
      signatureWorkflows.sendSignatureCompletedEmail,
      { requestId: request._id },
    );

    return { requestId: request._id as Id<"signatureRequests"> };
  },
});

export const decline = mutation({
  args: {
    token: v.string(),
    reason: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    if (!args.token) throw new Error("Missing signature token");
    if (args.reason && args.reason.length > 2000) {
      throw new Error("Decline reason exceeds maximum length of 2000 characters");
    }

    const request = await ctx.db
      .query("signatureRequests")
      .withIndex("by_token", (q) => q.eq("accessToken", args.token))
      .first();
    if (!request) throw new Error("Signature request not found");
    if (request.status === "signed") throw new Error("Already signed");

    const now = Date.now();
    await ctx.db.patch(request._id, {
      status: "declined",
      declineReason: args.reason,
      auditTrail: [
        ...(request.auditTrail || []),
        { event: "document_declined", timestamp: now },
      ],
    });
  },
});

export const getByEmail = query({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    if (!EMAIL_REGEX.test(args.email)) return [];
    return await ctx.db
      .query("signatureRequests")
      .withIndex("by_recipient_email", (q) => q.eq("recipientEmail", args.email.toLowerCase()))
      .filter((q) => q.neq(q.field("status"), "expired"))
      .order("desc")
      .take(20);
  },
});

export const stats = query({
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return { total: 0, pending: 0, signed: 0, declined: 0, expired: 0 };
    }

    const all = await ctx.db
      .query("signatureRequests")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    return {
      total: all.length,
      pending: all.filter((r) => r.status === "pending" || r.status === "sent" || r.status === "viewed").length,
      signed: all.filter((r) => r.status === "signed").length,
      declined: all.filter((r) => r.status === "declined").length,
      expired: all.filter((r) => r.status === "expired").length,
    };
  },
});
