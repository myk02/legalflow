import { query } from "./_generated/server";
import { v } from "convex/values";
import { requireStaff, getAuthUserId } from "./auth";

const getPeriodDates = (period: "month" | "quarter" | "year") => {
  const now = new Date();
  const end = now.getTime();
  let start = 0;

  if (period === "month") {
    start = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  } else if (period === "quarter") {
    const quarter = Math.floor(now.getMonth() / 3);
    start = new Date(now.getFullYear(), quarter * 3, 1).getTime();
  } else if (period === "year") {
    start = new Date(now.getFullYear(), 0, 1).getTime();
  }

  return { start, end };
};

export const getDashboardStats = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthorized");
    const matters = await ctx.db.query("matters").withIndex("by_user", (q) => q.eq("userId", userId)).collect();
    const invoices = await ctx.db.query("invoices").withIndex("by_user", (q) => q.eq("userId", userId)).collect();
    const timeEntries = await ctx.db.query("timeEntries").withIndex("by_user", (q) => q.eq("userId", userId)).collect();

    // Active Cases
    const activeMatters = matters.filter(m => m.status !== "closed" && m.status !== "settled");

    // Monthly Revenue (Invoices paid this month)
    const { start: monthStart } = getPeriodDates("month");
    const monthlyRevenue = invoices
      .filter(i => i.status === "paid" && (i.paidDate || 0) >= monthStart)
      .reduce((sum, i) => sum + i.total, 0);

    // Billable Hours (Month to date)
    const monthlyBillableHours = timeEntries
      .filter(t => t.date >= monthStart)
      .reduce((sum, t) => sum + t.duration, 0);

    // Outstanding Invoices
    const outstandingAmount = invoices
      .filter(i => i.status === "sent" || i.status === "overdue")
      .reduce((sum, i) => sum + i.total, 0);

    return {
      activeCases: activeMatters.length,
      monthlyRevenue,
      monthlyBillableHours,
      outstandingAmount
    };
  },
});

export const getRevenueTrends = query({
  args: { range: v.string() }, // "6months" | "year"
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const invoices = await ctx.db.query("invoices").withIndex("by_user", (q) => q.eq("userId", userId)).collect();
    const now = new Date();
    const data = [];

    // Generate last 6 months buckets
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthName = d.toLocaleString('default', { month: 'short' });
      const monthStart = d.getTime();
      const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0).getTime();

      const monthlyTotal = invoices
        .filter(inv =>
          inv.status === "paid" &&
          (inv.paidDate || 0) >= monthStart &&
          (inv.paidDate || 0) <= monthEnd
        )
        .reduce((sum, inv) => sum + inv.total, 0);

      data.push({ name: monthName, value: monthlyTotal });
    }

    return data;
  },
});

export const getCaseDistribution = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const matters = await ctx.db
      .query("matters")
      .withIndex("by_user", (q) => q.eq("userId", userId!))
      .collect();

    const now = new Date();
    const nowMs = now.getTime();
    const closedStatuses = new Set(["closed", "settled", "Closed"]);

    // --- KPI Metrics ---
    const activeMatters = matters.filter(m => !closedStatuses.has(m.status)).length;
    const closedMattersTotal = matters.filter(m => closedStatuses.has(m.status)).length;

    const closedWithDates = matters.filter(
      m => closedStatuses.has(m.status) && m.closeDate && m.openDate
    );
    const avgResolutionDays = closedWithDates.length > 0
      ? Math.round(
          closedWithDates.reduce((sum, m) => sum + ((m.closeDate! - m.openDate) / 86400000), 0) /
            closedWithDates.length
        )
      : null;

    const mattersWithDeadlines = matters.filter(
      m => m.nextDeadline && m.nextDeadline > nowMs
    ).length;

    // --- Status Distribution ---
    const byStatusMap: Record<string, number> = {};
    matters.forEach(m => {
      const s = m.status || "Unknown";
      byStatusMap[s] = (byStatusMap[s] || 0) + 1;
    });
    const byStatus = Object.entries(byStatusMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);

    // --- Practice Area (top 6 + Other) ---
    const byAreaMap: Record<string, number> = {};
    matters.forEach(m => {
      const area = m.practiceArea || "Unassigned";
      byAreaMap[area] = (byAreaMap[area] || 0) + 1;
    });
    let byPracticeArea = Object.entries(byAreaMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
    if (byPracticeArea.length > 6) {
      const top6 = byPracticeArea.slice(0, 6);
      const remaining = byPracticeArea.slice(6).reduce((sum, item) => sum + item.value, 0);
      byPracticeArea = [...top6, { name: "Other", value: remaining }];
    }

    // --- Matter Type (top 6 + Other) ---
    const byTypeMap: Record<string, number> = {};
    matters.forEach(m => {
      const t = m.type || "Other";
      byTypeMap[t] = (byTypeMap[t] || 0) + 1;
    });
    let byType = Object.entries(byTypeMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
    if (byType.length > 6) {
      const top6 = byType.slice(0, 6);
      const remaining = byType.slice(6).reduce((sum, item) => sum + item.value, 0);
      byType = [...top6, { name: "Other", value: remaining }];
    }

    // --- Case Volume Over Time (last 12 months) ---
    const volumeOverTime: Array<{ month: string; opened: number; closed: number }> = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthStart = d.getTime();
      const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0).getTime();
      const monthName = d.toLocaleString("default", { month: "short", year: "2-digit" });
      const opened = matters.filter(m => m.openDate >= monthStart && m.openDate <= monthEnd).length;
      const closed = matters.filter(
        m => m.closeDate && m.closeDate >= monthStart && m.closeDate <= monthEnd
      ).length;
      volumeOverTime.push({ month: monthName, opened, closed });
    }

    // --- Case Aging ---
    const agingBuckets = [
      { range: "0-30 days", min: 0, max: 30 },
      { range: "31-60 days", min: 31, max: 60 },
      { range: "61-90 days", min: 61, max: 90 },
      { range: "91-180 days", min: 91, max: 180 },
      { range: "180+ days", min: 181, max: Infinity },
    ];
    const caseAging = agingBuckets.map(b => {
      const count = matters.filter(m => {
        const age = (nowMs - m.openDate) / 86400000;
        return age >= b.min && age < b.max;
      }).length;
      return { range: b.range, count };
    });

    // --- Priority Distribution ---
    const byPriorityMap: Record<string, number> = {};
    matters.forEach(m => {
      const p = m.priority || "none";
      byPriorityMap[p] = (byPriorityMap[p] || 0) + 1;
    });
    const byPriority = Object.entries(byPriorityMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);

    // --- Attorney Workload ---
    const byAttorneyMap: Record<string, number> = {};
    matters.forEach(m => {
      const a = m.assignedAttorneyId || "Unassigned";
      byAttorneyMap[a] = (byAttorneyMap[a] || 0) + 1;
    });
    const byAttorney = Object.entries(byAttorneyMap)
      .map(([name, value]) => ({ name: name === "Unassigned" ? "Unassigned" : name, value }))
      .sort((a, b) => b.value - a.value);

    return {
      metrics: {
        activeMatters,
        closedMatters: closedMattersTotal,
        avgResolutionDays,
        mattersWithDeadlines,
      },
      byStatus,
      byPracticeArea,
      byType,
      volumeOverTime,
      caseAging,
      byPriority,
      byAttorney,
    };
  },
});

export const getAttorneyMetrics = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const timeEntries = await ctx.db.query("timeEntries").withIndex("by_user", (q) => q.eq("userId", userId)).collect();
    const users = await ctx.db.query("users").collect(); // Assuming users table exists and maps to attorneyId

    const metrics: Record<string, { hours: number, value: number, name: string }> = {};

    timeEntries.forEach(t => {
      const attorneyId = t.attorneyId ?? "unknown";
      if (!metrics[attorneyId]) {
        const user = users.find(u => u.clerkId === attorneyId || u.email === attorneyId);
        metrics[attorneyId] = {
          hours: 0,
          value: 0,
          name: user ? (user.name ?? "Unknown") : (attorneyId.split('@')[0] || "Unknown")
        };
      }
      metrics[attorneyId].hours += t.duration;
      metrics[attorneyId].value += (t.duration * t.billableRate);
    });

    return Object.values(metrics);
  },
});
