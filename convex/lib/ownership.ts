import { AuthCtx, getAuthUserId, requireStaff } from "../auth";

type Ownable = { userId?: string };

/** Returns null when the record is missing or owned by another user. */
export async function getOwnedRecord<T extends Ownable>(
  ctx: AuthCtx,
  record: T | null,
): Promise<T | null> {
  await requireStaff(ctx);
  const userId = await getAuthUserId(ctx);
  if (!record || record.userId !== userId) {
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
