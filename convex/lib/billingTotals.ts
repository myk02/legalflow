import { QueryCtx } from "../_generated/server";

/**
 * SINGLE billing-totals helper (Phase 3d).
 * billingSummary.get and reports.getDashboardStats both derive from here —
 * invoices + timeEntries are the only sources of truth. The legacy
 * `billingSummary` table is no longer read (kept for the deprecated
 * `billingSummary.update` writer only).
 */
export async function getBillingTotals(ctx: QueryCtx, userId: string) {
  const invoices = await ctx.db
    .query("invoices")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .collect();
  const timeEntries = await ctx.db
    .query("timeEntries")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .collect();

  const totalWhere = (status: string) =>
    invoices.filter((i) => i.status === status).reduce((s, i) => s + i.total, 0);

  const paid = totalWhere("paid");
  const overdue = totalWhere("overdue");
  const sent = totalWhere("sent");
  const unbilledTime = timeEntries
    .filter((t) => !t.billed)
    .reduce((s, t) => s + t.duration * t.billableRate, 0);

  return { invoices, timeEntries, paid, overdue, sent, unbilledTime };
}
