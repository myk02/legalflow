/**
 * Team Management
 * Handle team members, invitations, roles, and acceptance flow
 */

import { v } from "convex/values";
import { mutation, query, internalMutation } from "./_generated/server";
import { requireStaff } from "./auth";
import { internal } from "./_generated/api";

// Sub-module actions live under their folder path in the generated api.
const teamInviteEmails = internal["email/teamInvites" as keyof typeof internal] as any;

export const ROLES = {
  OWNER: "owner",
  ADMIN: "admin",
  MEMBER: "member",
  GUEST: "guest",
} as const;

export const VALID_ROLES = Object.values(ROLES);

const ROLE_RANK: Record<string, number> = {
  [ROLES.OWNER]: 4,
  [ROLES.ADMIN]: 3,
  [ROLES.MEMBER]: 2,
  [ROLES.GUEST]: 1,
};

function generateInviteToken(): string {
  const random =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().replace(/-/g, "")
      : `${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
  return `inv_${random}`;
}

async function getMemberBySubject(ctx: any, subject: string) {
  return await ctx.db
    .query("teamMembers")
    .withIndex("by_user_id", (q: any) => q.eq("userId", subject))
    .first();
}

/**
 * Resolve the caller's firm id. Legacy rows without a firmId self-heal to
 * the member's own subject (they were effectively their own firm).
 */
function resolveFirmId(member: { firmId?: string } | null | undefined, subject: string): string {
  return member?.firmId ?? subject;
}

/** Can this actor see/manage a team row (member or invitation)? */
function canAccessRow(
  actorFirmId: string,
  actorSubject: string,
  row: { firmId?: string; invitedBy?: string }
): boolean {
  if (row.firmId) return row.firmId === actorFirmId;
  // Legacy row without firmId: only visible to whoever invited it (or itself).
  return !row.invitedBy || row.invitedBy === actorSubject;
}

async function requireMinimumRole(ctx: any, minimum: string) {
  const auth = await requireStaff(ctx);
  let member = await getMemberBySubject(ctx, auth.identity.subject);

  if (!member) {
    // Bootstrap: if no team exists yet, the first provisioned staff member
    // becomes the owner so a fresh practice can send its first invitation.
    const allMembers = await ctx.db.query("teamMembers").collect();
    const hasOwner = allMembers.some((m: any) => m.role === ROLES.OWNER);
    if (!hasOwner) {
      const insertedId = await ctx.db.insert("teamMembers", {
        userId: auth.identity.subject,
        email: auth.identity.email ?? "",
        name: auth.identity.name ?? auth.identity.email ?? "Owner",
        role: ROLES.OWNER,
        status: "active",
        joinedAt: Date.now(),
        lastActiveAt: Date.now(),
        firmId: auth.identity.subject,
      });
      member = await ctx.db.get(insertedId);
    }
  }

  if (!member) throw new Error("You are not a team member");
  if ((ROLE_RANK[member.role ?? ""] ?? 0) < (ROLE_RANK[minimum] ?? 0)) {
    throw new Error("Insufficient permissions");
  }

  // Self-heal legacy owner/admin rows so firm filtering works for them.
  if (!member.firmId) {
    await ctx.db.patch(member._id, { firmId: auth.identity.subject });
    member = { ...member, firmId: auth.identity.subject };
  }

  return { auth, member };
}

// Get all team members (scoped to the caller's firm)
export const listMembers = query({
  args: { search: v.optional(v.string()) },
  handler: async (ctx, args) => {
    await requireStaff(ctx);

    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    const me = await getMemberBySubject(ctx, identity.subject);
    const myFirmId = resolveFirmId(me, identity.subject);

    const members = await ctx.db
      .query("teamMembers")
      .withIndex("by_firm_id", (q) => q.eq("firmId", myFirmId))
      .collect();

    // Legacy rows without a firmId that belong to this caller's invites.
    const legacy = (await ctx.db.query("teamMembers").collect()).filter(
      (m) => !m.firmId && canAccessRow(myFirmId, identity.subject, m)
    );

    let filtered = [...members, ...legacy.filter((m) => !members.some((x) => x._id === m._id))];
    if (args.search) {
      const q = args.search.toLowerCase();
      filtered = filtered.filter(
        (m) =>
          (m.name ?? "").toLowerCase().includes(q) ||
          (m.email ?? "").toLowerCase().includes(q) ||
          (m.role ?? "").toLowerCase().includes(q)
      );
    }

    return filtered;
  },
});

// Get current user's team membership info
export const getMyMembership = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    return await ctx.db
      .query("teamMembers")
      .withIndex("by_user_id", (q) => q.eq("userId", identity.subject))
      .first();
  },
});

// Record whether the invitation email was actually delivered (audit).
export const recordInvitationEmailResult = internalMutation({
  args: { invitationId: v.id("teamInvitations"), delivered: v.boolean() },
  handler: async (ctx, args) => {
    const invitation = await ctx.db.get(args.invitationId);
    if (!invitation) return;
    await ctx.db.patch(args.invitationId, {
      lastEmailDelivered: args.delivered,
      lastEmailAttemptAt: Date.now(),
    });
  },
});

// Send team invitation
export const inviteMember = mutation({
  args: {
    email: v.string(),
    role: v.string(),
    message: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { auth, member } = await requireMinimumRole(ctx, ROLES.ADMIN);
    const identity = auth.identity;

    if (!VALID_ROLES.includes(args.role as (typeof VALID_ROLES)[number])) {
      throw new Error("Invalid role");
    }
    if (args.role === ROLES.OWNER && member.role !== ROLES.OWNER) {
      throw new Error("Only the owner can invite another owner");
    }

    const email = args.email.trim().toLowerCase();
    const firmId = resolveFirmId(member, identity.subject);

    // Duplicate checks are scoped to this firm — the same person may
    // legitimately belong to more than one practice.
    const existingMember = await ctx.db
      .query("teamMembers")
      .withIndex("by_email", (q) => q.eq("email", email))
      .first();

    if (
      existingMember &&
      canAccessRow(firmId, identity.subject, existingMember)
    ) {
      throw new Error("User is already a team member");
    }

    const existingInvitation = await ctx.db
      .query("teamInvitations")
      .withIndex("by_email", (q) => q.eq("email", email))
      .filter((q) => q.eq(q.field("status"), "pending"))
      .first();

    if (
      existingInvitation &&
      canAccessRow(firmId, identity.subject, existingInvitation)
    ) {
      throw new Error("Invitation already sent to this email");
    }

    const token = generateInviteToken();
    const expiresAt = Date.now() + 7 * 24 * 60 * 60 * 1000;

    const invitationId = await ctx.db.insert("teamInvitations", {
      email,
      role: args.role,
      message: args.message,
      token,
      invitedBy: identity.subject,
      invitedAt: Date.now(),
      expiresAt,
      status: "pending",
      firmId,
    });

    // Deliver the invitation email asynchronously.
    const inviterName =
      member.name || auth.identity.name || auth.identity.email || "Your colleague";
    await ctx.scheduler.runAfter(0, teamInviteEmails.sendTeamInviteEmail, {
      invitationId,
      email,
      role: args.role,
      invitedByName: inviterName,
      token,
      expiresAt,
    });

    return { success: true, invitationId, email, role: args.role, token };
  },
});

// Bulk invite multiple members at once
export const bulkInvite = mutation({
  args: {
    invitations: v.array(
      v.object({
        email: v.string(),
        role: v.string(),
        message: v.optional(v.string()),
      })
    ),
  },
  handler: async (ctx, args) => {
    const { auth, member } = await requireMinimumRole(ctx, ROLES.ADMIN);
    const identity = auth.identity;
    const firmId = resolveFirmId(member, identity.subject);

    const results = { success: 0, skipped: 0, errors: [] as string[] };

    for (const inv of args.invitations) {
      const email = inv.email.trim().toLowerCase();
      if (!email) {
        results.errors.push("Empty email address");
        results.skipped++;
        continue;
      }

      try {
        const existingMember = await ctx.db
          .query("teamMembers")
          .withIndex("by_email", (q) => q.eq("email", email))
          .first();

        if (
          existingMember &&
          canAccessRow(firmId, identity.subject, existingMember)
        ) {
          results.skipped++;
          continue;
        }

        const existingInvitation = await ctx.db
          .query("teamInvitations")
          .withIndex("by_email", (q) => q.eq("email", email))
          .filter((q) => q.eq(q.field("status"), "pending"))
          .first();

        if (
          existingInvitation &&
          canAccessRow(firmId, identity.subject, existingInvitation)
        ) {
          results.skipped++;
          continue;
        }

        const token = generateInviteToken();
        const expiresAt = Date.now() + 7 * 24 * 60 * 60 * 1000;

        const invitationRowId = await ctx.db.insert("teamInvitations", {
          email,
          role: inv.role || "member",
          message: inv.message,
          token,
          invitedBy: identity.subject,
          invitedAt: Date.now(),
          expiresAt,
          status: "pending",
          firmId,
        });

        await ctx.scheduler.runAfter(0, teamInviteEmails.sendTeamInviteEmail, {
          invitationId: invitationRowId,
          email,
          role: inv.role || "member",
          invitedByName: member.name || identity.name || identity.email || undefined,
          token,
          expiresAt,
        });

        results.success++;
      } catch (err) {
        results.errors.push(`${email}: ${err instanceof Error ? err.message : "Unknown error"}`);
      }
    }

    return results;
  },
});

// Accept an invitation using token
export const acceptInvitation = mutation({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated. Please sign in first.");

    const invitation = await ctx.db
      .query("teamInvitations")
      .withIndex("by_token", (q) => q.eq("token", args.token))
      .first();

    if (!invitation) throw new Error("Invalid invitation token");
    if (invitation.status !== "pending") throw new Error("This invitation is no longer valid");
    if (Date.now() > invitation.expiresAt) throw new Error("This invitation has expired");

    const acceptorEmail = (identity.email ?? "").trim().toLowerCase();
    if (!acceptorEmail || acceptorEmail !== (invitation.email ?? "").trim().toLowerCase()) {
      throw new Error(
        "This invitation was sent to a different email address. Sign in with the invited account."
      );
    }

    const existingMember = await ctx.db
      .query("teamMembers")
      .withIndex("by_user_id", (q) => q.eq("userId", identity.subject))
      .first();

    if (existingMember) {
      await ctx.db.patch(invitation._id, { status: "accepted", acceptedAt: Date.now() });
      return { success: true, message: "You are already a team member" };
    }

    await ctx.db.insert("teamMembers", {
      userId: identity.subject,
      email: identity.email ?? invitation.email,
      name: identity.name ?? invitation.email,
      role: invitation.role,
      status: "active",
      joinedAt: Date.now(),
      invitedBy: invitation.invitedBy,
      lastActiveAt: Date.now(),
      firmId: invitation.firmId ?? invitation.invitedBy,
    });

    await ctx.db.patch(invitation._id, {
      status: "accepted",
      acceptedAt: Date.now(),
    });

    return { success: true, message: "Welcome to the team!" };
  },
});

// Get invitation by token (for the accept page)
export const getInviteByToken = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const invitation = await ctx.db
      .query("teamInvitations")
      .withIndex("by_token", (q) => q.eq("token", args.token))
      .first();

    if (!invitation) return null;

    const [localPart, domain] = (invitation.email ?? "").split("@");
    const maskedEmail =
      localPart.length <= 2
        ? `${localPart[0] ?? ""}••@${domain ?? ""}`
        : `${localPart.slice(0, 2)}${"•".repeat(Math.max(1, localPart.length - 2))}@${domain ?? ""}`;

    return {
      email: maskedEmail,
      role: invitation.role,
      invitedAt: invitation.invitedAt,
      expiresAt: invitation.expiresAt,
      status: invitation.status,
      expired: Date.now() > invitation.expiresAt,
    };
  },
});

// Remove team member
export const removeMember = mutation({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    const { auth, member: actor } = await requireMinimumRole(ctx, ROLES.ADMIN);
    const identity = auth.identity;

    if (args.userId === identity.subject) {
      throw new Error("Cannot remove yourself from the team");
    }

    const member = await ctx.db
      .query("teamMembers")
      .withIndex("by_user_id", (q) => q.eq("userId", args.userId))
      .first();

    if (!member) throw new Error("Team member not found");
    if (
      !canAccessRow(
        resolveFirmId(actor, actor.userId),
        actor.userId,
        member
      )
    ) {
      throw new Error("Team member not found in your firm");
    }
    if (member.role === ROLES.OWNER) throw new Error("Cannot remove the team owner");
    if (
      (ROLE_RANK[member.role ?? ""] ?? 0) >= (ROLE_RANK[actor.role ?? ""] ?? 0) &&
      actor.role !== ROLES.OWNER
    ) {
      throw new Error("You can only remove members below your role");
    }

    await ctx.db.delete(member._id);
    return { success: true };
  },
});

// Update member role
export const updateMemberRole = mutation({
  args: { userId: v.string(), role: v.string() },
  handler: async (ctx, args) => {
    const { member: actor } = await requireMinimumRole(ctx, ROLES.ADMIN);

    if (!VALID_ROLES.includes(args.role as (typeof VALID_ROLES)[number])) {
      throw new Error("Invalid role");
    }
    if (args.role === ROLES.OWNER && actor.role !== ROLES.OWNER) {
      throw new Error("Only the owner can assign the owner role");
    }

    const member = await ctx.db
      .query("teamMembers")
      .withIndex("by_user_id", (q) => q.eq("userId", args.userId))
      .first();

    if (!member) throw new Error("Team member not found");
    if (
      !canAccessRow(
        resolveFirmId(actor, actor.userId),
        actor.userId,
        member
      )
    ) {
      throw new Error("Team member not found in your firm");
    }
    if (member.role === ROLES.OWNER && actor.role !== ROLES.OWNER) {
      throw new Error("Cannot change the owner's role");
    }
    if (member.userId !== actor.userId && (ROLE_RANK[member.role ?? ""] ?? 0) >= (ROLE_RANK[actor.role ?? ""] ?? 0)) {
      throw new Error("You can only change roles of members below your rank");
    }

    await ctx.db.patch(member._id, { role: args.role });
    return { success: true };
  },
});

// Transfer ownership to another member
export const transferOwnership = mutation({
  args: { newOwnerId: v.string() },
  handler: async (ctx, args) => {
    const auth = await requireStaff(ctx);
    const identity = auth.identity;

    const currentOwner = await ctx.db
      .query("teamMembers")
      .withIndex("by_user_id", (q) => q.eq("userId", identity.subject))
      .first();

    if (!currentOwner || currentOwner.role !== ROLES.OWNER) {
      throw new Error("Only the owner can transfer ownership");
    }

    if (args.newOwnerId === identity.subject) {
      throw new Error("Cannot transfer ownership to yourself");
    }

    const newOwner = await ctx.db
      .query("teamMembers")
      .withIndex("by_user_id", (q) => q.eq("userId", args.newOwnerId))
      .first();

    if (!newOwner) throw new Error("Target member not found");
    if (
      !canAccessRow(
        resolveFirmId(currentOwner, identity.subject),
        identity.subject,
        newOwner
      )
    ) {
      throw new Error("Target member not found in your firm");
    }

    await ctx.db.patch(currentOwner._id, { role: ROLES.ADMIN });
    await ctx.db.patch(newOwner._id, { role: ROLES.OWNER });

    return { success: true };
  },
});

// Get pending invitations (scoped to the caller's firm)
export const listInvitations = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);

    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    const me = await getMemberBySubject(ctx, identity.subject);
    const myFirmId = resolveFirmId(me, identity.subject);

    const allInvitations = (await ctx.db
      .query("teamInvitations")
      .withIndex("by_firm_id", (q) => q.eq("firmId", myFirmId))
      .collect())
      .concat(
        (await ctx.db.query("teamInvitations").collect()).filter(
          (inv) => !inv.firmId && canAccessRow(myFirmId, identity.subject, inv)
        )
      )
      .filter(
        (inv, i, arr) => arr.findIndex((x) => x._id === inv._id) === i
      )
      .filter((q) =>
        q.status === "pending" || q.status === "expired"
      );

    const now = Date.now();
    return allInvitations.map((inv) => {
      if (inv.status === "pending" && now > inv.expiresAt) {
        return { ...inv, status: "expired", expired: true };
      }
      return { ...inv, expired: now > inv.expiresAt };
    });
  },
});

// Cancel invitation
export const cancelInvitation = mutation({
  args: { invitationId: v.id("teamInvitations") },
  handler: async (ctx, args) => {
    const { auth, member: actor } = await requireMinimumRole(ctx, ROLES.ADMIN);
    const identity = auth.identity;

    const invitation = await ctx.db.get(args.invitationId);
    if (!invitation) throw new Error("Invitation not found");
    if (
      !canAccessRow(resolveFirmId(actor, identity.subject), identity.subject, invitation)
    ) {
      throw new Error("Invitation not found");
    }
    if (invitation.status !== "pending") throw new Error("Can only cancel pending invitations");

    await ctx.db.patch(args.invitationId, { status: "cancelled" });
    return { success: true };
  },
});

// Resend invitation — actually re-delivers the invitation email.
export const resendInvitation = mutation({
  args: { invitationId: v.id("teamInvitations") },
  handler: async (ctx, args) => {
    const { auth, member: actor } = await requireMinimumRole(ctx, ROLES.ADMIN);
    const identity = auth.identity;

    const invitation = await ctx.db.get(args.invitationId);
    if (!invitation) throw new Error("Invitation not found");
    if (
      !canAccessRow(resolveFirmId(actor, identity.subject), identity.subject, invitation)
    ) {
      throw new Error("Invitation not found");
    }

    const expiresAt = Date.now() + 7 * 24 * 60 * 60 * 1000;
    // Rotate the token on resend so any stale link stops working.
    const token = generateInviteToken();

    await ctx.db.patch(args.invitationId, {
      expiresAt,
      status: "pending",
      token,
    });

    await ctx.scheduler.runAfter(0, teamInviteEmails.sendTeamInviteEmail, {
      invitationId: args.invitationId,
      email: invitation.email ?? "",
      role: invitation.role ?? "member",
      invitedByName: actor.name || identity.name || identity.email || undefined,
      token,
      expiresAt,
    });

    return { success: true };
  },
});

// Update last active timestamp
export const updateLastActive = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return { success: false };

    const member = await ctx.db
      .query("teamMembers")
      .withIndex("by_user_id", (q) => q.eq("userId", identity.subject))
      .first();

    if (member) {
      await ctx.db.patch(member._id, { lastActiveAt: Date.now() });
    }

    return { success: true };
  },
});
