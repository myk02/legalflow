"use node";

import { v } from "convex/values";
import { action, internalAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { sha256Hex } from "./lib/sha256";

/**
 * Document integrity for e-signatures (ESIGN/UETA tamper evidence).
 *
 * sealDocument — runs right after a request is sent. Computes the SHA-256
 * hash of the exact bytes the recipient will sign and stores it as the
 * point-in-time "seal". The hash is later embedded in the completion
 * certificate, so any post-signing alteration of the source document is
 * provable by re-hashing.
 *
 * verify — owner-triggered re-hash of the current document content against
 * the stored seal. Appends an `integrity_verified` audit event with the
 * outcome so the verification attempt itself becomes part of the record.
 */

async function computeDocumentHash(
  ctx: { storage: { getUrl: (id: unknown) => Promise<string | null> } },
  doc: {
    generatedContent?: string;
    storageId?: string;
    storageUrl?: string;
  },
): Promise<string | null> {
  if (doc.generatedContent) {
    return await sha256Hex(doc.generatedContent);
  }

  let url = doc.storageUrl ?? null;
  if (!url && doc.storageId) {
    url = await ctx.storage.getUrl(doc.storageId);
  }
  if (!url) return null;

  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const bytes = new Uint8Array(await res.arrayBuffer());
    return await sha256Hex(bytes);
  } catch {
    return null;
  }
}

export const sealDocument = internalAction({
  args: { requestId: v.id("signatureRequests") },
  handler: async (ctx, args): Promise<void> => {
    const request = await ctx.runQuery(
      internal.esignatureInternal.getSignatureRequestById,
      { requestId: args.requestId },
    );
    if (!request) return;

    const doc = await ctx.runQuery(
      internal.esignatureInternal.getDocumentForSeal,
      { documentId: request.documentId },
    );
    const documentHash = await computeDocumentHash(ctx, doc);

    await ctx.runMutation(internal.esignatureInternal.recordSealed, {
      requestId: args.requestId,
      documentHash,
    });
  },
});

export const verify = action({
  args: { requestId: v.id("signatureRequests") },
  handler: async (ctx, args): Promise<{ match: boolean }> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const request = await ctx.runQuery(
      internal.esignatureInternal.getSignatureRequestById,
      { requestId: args.requestId },
    );
    if (!request) throw new Error("Signature request not found");

    const clerkUserId =
      identity.subject || identity.tokenIdentifier.split("|")[1] || identity.tokenIdentifier;
    if (request.userId !== clerkUserId) {
      throw new Error("Forbidden: you do not own this request");
    }

    if (!request.documentHash) {
      throw new Error("This request was not sealed with a document hash");
    }
    if (request.status !== "signed") {
      throw new Error("Only signed requests can be verified");
    }

    const doc = await ctx.runQuery(
      internal.esignatureInternal.getDocumentForSeal,
      { documentId: request.documentId },
    );
    const currentHash = await computeDocumentHash(ctx, doc);
    const match = currentHash !== null && currentHash === request.documentHash;

    await ctx.runMutation(internal.esignatureInternal.recordVerification, {
      requestId: args.requestId,
      match,
    });

    return { match };
  },
});
