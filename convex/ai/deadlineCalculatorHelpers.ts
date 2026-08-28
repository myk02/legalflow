import { mutation, query } from "../_generated/server";
import { v } from "convex/values";
import { assertMatterOwnership, getAuthUserId, requireActiveStaff, requireStaff } from "../auth";

export const saveDeadline = mutation({
  args: {
    matterId: v.id("matters"),
    title: v.string(),
    description: v.string(),
    dueDate: v.number(),
    priority: v.string(),
    category: v.string(),
    ruleReference: v.optional(v.string()),
    consequences: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const { userId } = await assertMatterOwnership(ctx, args.matterId);

    return await ctx.db.insert("tasks", {
      userId,
      matterId: args.matterId,
      title: args.title,
      description: args.description,
      dueDate: args.dueDate,
      priority: args.priority,
      status: "Pending",
      assignedTo: "system",
      createdBy: "deadline-calculator",
      createdDate: Date.now(),
    });
  },
});

export const getDeadlines = query({
  args: {
    matterId: v.id("matters"),
  },
  handler: async (ctx, args) => {
    await assertMatterOwnership(ctx, args.matterId);

    return await ctx.db
      .query("tasks")
      .filter((q) =>
        q.and(
          q.eq(q.field("matterId"), args.matterId),
          q.eq(q.field("createdBy"), "deadline-calculator")
        )
      )
      .order("desc")
      .collect();
  },
});

export const calculateRiskScore = query({
  args: {
    matterId: v.id("matters"),
  },
  handler: async (ctx, args) => {
    await assertMatterOwnership(ctx, args.matterId);

    const deadlines = await ctx.db
      .query("tasks")
      .filter((q) =>
        q.and(
          q.eq(q.field("matterId"), args.matterId),
          q.eq(q.field("status"), "Pending")
        )
      )
      .collect();

    const now = Date.now();
    const oneDayMs = 24 * 60 * 60 * 1000;
    const threeDaysMs = 3 * oneDayMs;
    const oneWeekMs = 7 * oneDayMs;

    let criticalCount = 0;
    let highCount = 0;
    let mediumCount = 0;
    let lowCount = 0;

    for (const deadline of deadlines) {
      const timeUntil = deadline.dueDate - now;

      if (timeUntil < 0 || timeUntil < oneDayMs) {
        criticalCount++;
      } else if (timeUntil < threeDaysMs) {
        highCount++;
      } else if (timeUntil < oneWeekMs) {
        mediumCount++;
      } else {
        lowCount++;
      }
    }

    const riskScore = Math.min(
      100,
      (criticalCount * 40) + (highCount * 20) + (mediumCount * 10) + (lowCount * 2)
    );

    return {
      riskScore,
      riskLevel: riskScore > 60 ? "critical" : riskScore > 30 ? "high" : riskScore > 10 ? "medium" : "low",
      criticalCount,
      highCount,
      mediumCount,
      lowCount,
      totalDeadlines: deadlines.length,
    };
  },
});

export const checkConflicts = query({
  args: {
    userId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthorized");
    if (args.userId && args.userId !== userId) {
      throw new Error("Forbidden");
    }

    const allDeadlines = await ctx.db
      .query("tasks")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .filter((q) => q.eq(q.field("status"), "Pending"))
      .collect();

    const dateGroups = new Map<string, typeof allDeadlines>();

    for (const deadline of allDeadlines) {
      const dateKey = new Date(deadline.dueDate).toDateString();
      if (!dateGroups.has(dateKey)) {
        dateGroups.set(dateKey, []);
      }
      dateGroups.get(dateKey)!.push(deadline);
    }

    const conflicts = [];
    for (const [date, deadlines] of dateGroups.entries()) {
      if (deadlines.length > 2) {
        conflicts.push({
          date,
          count: deadlines.length,
          deadlines: deadlines.map(d => ({
            id: d._id,
            title: d.title,
            matterId: d.matterId,
            priority: d.priority,
          })),
        });
      }
    }

    return conflicts;
  },
});
