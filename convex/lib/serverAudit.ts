import { MutationCtx } from "../_generated/server";

/**
 * Server-side audit trail for business-critical mutations.
 *
 * Unlike client-driven activity logging, these entries are written inside
 * the mutation itself so they cannot be skipped by any caller (UI or API).
 */
export async function auditServerEvent(
  ctx: MutationCtx,
  opts: {
    userId: string | undefined | null;
    activityType: "data_create" | "data_update" | "data_delete" | "action";
    entityType: string;
    entityId?: string;
    entityName?: string;
    action?: string;
    metadata?: Record<string, unknown>;
  }
): Promise<void> {
  try {
    await ctx.db.insert("activityLogs", {
      userId: opts.userId ?? undefined,
      activityType: opts.activityType,
      entityType: opts.entityType,
      entityId: opts.entityId,
      entityName: opts.entityName,
      page: "server",
      action: opts.action,
      metadata: opts.metadata,
      timestamp: Date.now(),
    });
  } catch (e) {
    // Audit must never break the business operation.
    console.warn("[audit] failed to record server event", e);
  }
}
