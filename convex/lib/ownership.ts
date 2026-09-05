import { AuthCtx, getAuthUserId, requireStaff } from "../auth";
import { canAccessUser } from "./firmScope";

type Ownable = { userId?: string };

/**
 * Single-owner helpers with firm-aware semantics (Phase 3d): a row is
 * accessible when the caller owns it OR belongs to the owning firm.
 * Delegates to firmScope.canAccessUser — the one ownership implementation.
 * Returns null when the record is missing or outside the caller's firm.
 */
export async function getOwnedRecord<T extends Ownable>(
  ctx: AuthCtx,
  record: T | null,
): Promise<T | null> {
  await requireStaff(ctx);
  const userId = await getAuthUserId(ctx);
  if (!record || !(await canAccessUser(ctx, userId, record.userId))) {
    return null;
  }
  return record;
}

/** Throws when the record is missing or owned by another user. */
export async function requireOwnedRecord<T extends Ownable>(
  ctx: AuthCtx,
  record: T | null,
  label = "Resource",
): Promise<T> {
  const owned = await getOwnedRecord(ctx, record);
  if (!owned) {
    throw new Error(`${label} not found`);
  }
  return owned;
}
