import { MutationCtx, QueryCtx, query } from "./_generated/server";
import { Doc, Id } from "./_generated/dataModel";
import { v } from "convex/values";
import { evaluateAccess, AccessDecision } from "./accessPolicy";
import { canAccessUser } from "./lib/firmScope";

export type AuthCtx = MutationCtx | QueryCtx;

export type AuthRole = "staff" | "client";

export interface AuthInfo {
  identity: NonNullable<Awaited<ReturnType<AuthCtx["auth"]["getUserIdentity"]>>>;
  role: AuthRole;
  client: Doc<"clients"> | null;
  accessDecision?: AccessDecision;
  /** The local staff users record, when one exists for this identity. */
  userRecord?: Doc<"users"> | null;
}

const fetchClientByEmail = async (ctx: AuthCtx, email: string) => {
  const lowerEmail = email.toLowerCase();
  return await ctx.db
    .query("clients")
    .withIndex("by_email", (q) => q.eq("email", lowerEmail))
    .first();
};

export const getAuthInfo = async (ctx: AuthCtx): Promise<AuthInfo | null> => {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity || !identity.tokenIdentifier) {
    return null;
  }

  let client: Doc<"clients"> | null = null;
  if (identity.email) {
    client = await fetchClientByEmail(ctx, identity.email);
  }

  // Check if user has valid trial or subscription
  // Extract Clerk user ID from tokenIdentifier (format: "issuer|user_id")
  const clerkUserId = identity.subject || identity.tokenIdentifier.split("|")[1] || identity.tokenIdentifier;
  const user = await ctx.db
    .query("users")
    .withIndex("by_clerk_id", (q) => q.eq("clerkId", clerkUserId))
    .first();

  // Determine role. A registered staff user (a `users` record exists for this
  // Clerk identity) is ALWAYS staff, regardless of any client-email match. Only
  // users with NO `users` record at all AND a matching client portal record are
  // treated as clients. This prevents an expired trial (or a login email that
  // happens to match a `clients` row) from demoting a genuine staff user into a
  // "client" role and triggering "Forbidden: Staff access required".
  let role: AuthRole;
  let accessDecision: AccessDecision | undefined;
  if (user) {
    accessDecision = evaluateAccess(user, Date.now());
    role = "staff";

    // Invited team members ride the firm owner's subscription — their own
    // expired trial must not lock them out of the firm's paid workspace.
    if (!accessDecision.hasAccess && clerkUserId) {
      const membership = await ctx.db
        .query("teamMembers")
        .withIndex("by_user_id", (q) => q.eq("userId", clerkUserId))
        .first();
      if (membership && membership.firmId && membership.status !== "removed") {
        const owner = await ctx.db
          .query("users")
          .withIndex("by_clerk_id", (q) => q.eq("clerkId", membership.firmId))
          .first();
        if (owner) {
          const ownerDecision = evaluateAccess(owner, Date.now());
          if (ownerDecision.hasAccess) {
            accessDecision = ownerDecision;
          }
        }
      }
    }
  } else if (client && client.portalAccess) {
    role = "client";
  } else {
    // Unprovisioned identity: readable paths stay open (TrialGuard provisions
    // moments after sign-in), but requireActiveStaff denies all writes until a
    // real users record exists. This closes the paywall bypass.
    role = "staff";
    accessDecision = evaluateAccess(null);
  }

  return { identity, role, client, accessDecision, userRecord: user ?? null };
};

export const requireAuth = async (ctx: AuthCtx): Promise<AuthInfo> => {
  const auth = await getAuthInfo(ctx);
  if (!auth) {
    throw new Error("Unauthorized");
  }
  return auth;
};

export const requireStaff = async (ctx: AuthCtx) => {
  const auth = await requireAuth(ctx);
  if (auth.role !== "staff") {
    throw new Error("Forbidden: Staff access required");
  }

  // A user deleted in Clerk is deactivated locally and can no longer act.
  if (auth.userRecord?.deactivatedAt) {
    throw new Error("Account deactivated");
  }

  // Allow read access even if expired (read-only mode)
  return auth;
};

/** Strict check for mutations — blocks writes when access is expired */
export const requireActiveStaff = async (ctx: MutationCtx) => {
  const auth = await requireAuth(ctx);
  if (auth.role !== "staff") {
    throw new Error("Forbidden: Staff access required");
  }

  if (auth.accessDecision && !auth.accessDecision.hasAccess) {
    throw new Error("Access expired: Please subscribe to continue");
  }

  return auth;
};

export const requirePortalClient = async (ctx: AuthCtx) => {
  const auth = await requireAuth(ctx);
  if (!auth.client || !auth.client.portalAccess) {
    throw new Error("Portal access not enabled");
  }
  return auth;
};

/**
 * Internal query that actions can call via ctx.runQuery to verify staff status.
 * Action handlers cannot call requireStaff() directly because it expects AuthCtx (MutationCtx|QueryCtx).
 */
export const requireStaffInternal = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
  },
});

export async function assertMatterOwnership(ctx: AuthCtx, matterId: Id<"matters">) {
  await requireStaff(ctx);
  const userId = await getAuthUserId(ctx);
  if (!userId) throw new Error("Unauthorized");

  const matter = await ctx.db.get(matterId);
  // Firm-aware: team members act on firm-owned rows, not just their own.
  if (!matter || !(await canAccessUser(ctx, userId, matter.userId))) {
    throw new Error("Not authorized to access this matter");
  }

  return { userId, matter };
}

export async function assertDocumentOwnership(ctx: AuthCtx, documentId: Id<"documents">) {
  await requireStaff(ctx);
  const userId = await getAuthUserId(ctx);
  if (!userId) throw new Error("Unauthorized");

  const document = await ctx.db.get(documentId);
  if (!document) throw new Error("Document not found");

  if (document.userId && !(await canAccessUser(ctx, userId, document.userId))) {
    throw new Error("Not authorized to access this document");
  }

  if (document.matterId) {
    const matter = await ctx.db.get(document.matterId);
    if (!matter || !(await canAccessUser(ctx, userId, matter.userId))) {
      throw new Error("Not authorized to access this document");
    }
  } else if (!(await canAccessUser(ctx, userId, document.userId))) {
    throw new Error("Not authorized to access this document");
  }

  return { userId, document };
}

/** Callable from actions to verify the caller owns a matter */
export const verifyMatterAccess = query({
  args: { matterId: v.id("matters") },
  handler: async (ctx, args) => {
    await assertMatterOwnership(ctx, args.matterId);
  },
});

/** Callable from actions to verify the caller owns a document */
export const verifyDocumentAccess = query({
  args: { documentId: v.id("documents") },
  handler: async (ctx, args) => {
    await assertDocumentOwnership(ctx, args.documentId);
  },
});

// Input validation constants
export const VALIDATION = {
  MAX_STR_LENGTH: 2000,
  MAX_EMAIL_LENGTH: 320,
  MAX_PHONE_LENGTH: 50,
  MAX_NAME_LENGTH: 200,
  MAX_DESC_LENGTH: 5000,
  MAX_URL_LENGTH: 2048,
} as const;

export function validateString(value: string, fieldName: string, maxLength: number = VALIDATION.MAX_STR_LENGTH): void {
  if (typeof value !== "string") {
    throw new Error(`${fieldName} must be a string`);
  }
  if (value.trim().length === 0) {
    throw new Error(`${fieldName} cannot be empty`);
  }
  if (value.length > maxLength) {
    throw new Error(`${fieldName} exceeds maximum length of ${maxLength} characters`);
  }
}

export function validateOptionalString(value: string | undefined, fieldName: string, maxLength: number = VALIDATION.MAX_STR_LENGTH): void {
  if (value !== undefined) {
    validateString(value, fieldName, maxLength);
  }
}

export const getAuthUserId = async (ctx: AuthCtx): Promise<string | null> => {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity || !identity.tokenIdentifier) {
    return null;
  }
  // Return the Clerk user ID
  return identity.subject || identity.tokenIdentifier.split("|")[1] || identity.tokenIdentifier;
};
