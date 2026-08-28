import { QueryCtx, MutationCtx } from "../_generated/server";

/**
 * Firm scoping helpers.
 *
 * Data rows are owned by the firm OWNER's Clerk subject (userId). Team
 * members belong to a firm via teamMembers.firmId (also the owner's
 * subject). These helpers resolve "the set of user ids whose data I can
 * act on" and enforce role rules, so invited colleagues actually see and
 * work the firm's matters/clients/invoices instead of an empty workspace.
 */

export type FirmRole = "owner" | "admin" | "member" | "guest";

const ROLE_RANK: Record<string, number> = {
  owner: 4,
  admin: 3,
  member: 2,
  guest: 1,
};

async function getMyMembership(
  ctx: QueryCtx | MutationCtx,
  subject: string,
) {
  return await ctx.db
    .query("teamMembers")
    .withIndex("by_user_id", (q) => q.eq("userId", subject))
    .first();
}

/**
 * All Clerk subjects whose data belongs to my firm. Solo users (no team
 * membership) are their own firm: [subject].
 */
export async function getFirmUserIds(
  ctx: QueryCtx | MutationCtx,
  subject: string,
): Promise<string[]> {
  const me = await getMyMembership(ctx, subject);
  const firmId = me?.firmId ?? subject;

  const members = await ctx.db
    .query("teamMembers")
    .withIndex("by_firm_id", (q) => q.eq("firmId", firmId))
    .collect();

  const ids = new Set<string>([firmId]);
  for (const m of members) {
    if (m.userId && m.status !== "removed") ids.add(m.userId);
  }
  return [...ids];
}

/** Fast path: true when the caller is solo (no team row) — skip fan-out reads. */
export async function isSolo(ctx: QueryCtx | MutationCtx, subject: string): Promise<boolean> {
  const me = await getMyMembership(ctx, subject);
  return !me;
}

/** Can the caller act on a row owned by `rowUserId`? */
export async function canAccessUser(
  ctx: QueryCtx | MutationCtx,
  subject: string | null,
  rowUserId: string | undefined | null,
): Promise<boolean> {
  if (!subject) return false;
  if (!rowUserId) return false;
  if (rowUserId === subject) return true;
  const ids = await getFirmUserIds(ctx, subject);
  return ids.includes(rowUserId);
}

/**
 * Writes require at least "member". Guests are read-only; everyone else
 * (including solo owners) may write.
 */
export async function assertFirmWriter(
  ctx: MutationCtx,
  subject: string,
): Promise<void> {
  const me = await getMyMembership(ctx, subject);
  if (!me) return; // solo practitioner — always a writer
  const rank = ROLE_RANK[me.role ?? "member"] ?? 2;
  if (me.status === "removed") throw new Error("Your team access has been removed");
  if (rank < ROLE_RANK.member) {
    throw new Error("Read-only access: guests cannot make changes");
  }
}
