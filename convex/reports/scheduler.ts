import { v } from "convex/values";
import { mutation, query, internalMutation } from "../_generated/server";
import { internal } from "../_generated/api";
import { requireStaff, getAuthUserId } from "../auth";

// Create a scheduled report
export const create = mutation({
  args: {
    reportId: v.id("customReports"),
    schedule: v.string(),
    recipients: v.array(v.string()),
    format: v.string(),
    isActive: v.boolean(),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthorized");

    const report = await ctx.db.get(args.reportId);
    if (!report) throw new Error("Report not found");

    const nextRun = calculateNextRun(args.schedule);

    return await ctx.db.insert("scheduledReports", {
      ...args,
      createdBy: userId,
      createdAt: Date.now(),
      nextRun,
    });
  },
});

// Update scheduled report
export const update = mutation({
  args: {
    scheduledReportId: v.id("scheduledReports"),
    schedule: v.optional(v.string()),
    recipients: v.optional(v.array(v.string())),
    format: v.optional(v.string()),
    isActive: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthorized");

    const { scheduledReportId, ...updates } = args;
    const scheduledReport = await ctx.db.get(scheduledReportId);
    if (!scheduledReport) throw new Error("Scheduled report not found");
    if (scheduledReport.createdBy !== userId) throw new Error("Not authorized");

    const updateData: Record<string, unknown> = { ...updates };
    if (updates.schedule) {
      updateData.nextRun = calculateNextRun(updates.schedule);
    }

    await ctx.db.patch(scheduledReportId, updateData);
    return scheduledReportId;
  },
});

// Delete scheduled report
export const remove = mutation({
  args: { scheduledReportId: v.id("scheduledReports") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthorized");

    const scheduledReport = await ctx.db.get(args.scheduledReportId);
    if (!scheduledReport) throw new Error("Scheduled report not found");
    if (scheduledReport.createdBy !== userId) throw new Error("Not authorized");

    await ctx.db.delete(args.scheduledReportId);
  },
});

// List my scheduled reports
export const list = query({
  args: { reportId: v.optional(v.id("customReports")) },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    let scheduledReports = await ctx.db
      .query("scheduledReports")
      .filter((q) => q.eq(q.field("createdBy"), userId))
      .collect();

    if (args.reportId) {
      scheduledReports = scheduledReports.filter((sr) => sr.reportId === args.reportId);
    }

    const enriched = await Promise.all(
      scheduledReports.map(async (sr) => {
        const report = await ctx.db.get(sr.reportId);
        return { ...sr, reportName: report?.name, reportCategory: report?.category };
      })
    );

    return enriched.sort((a, b) => a.nextRun - b.nextRun);
  },
});

// Get a specific scheduled report
export const get = query({
  args: { scheduledReportId: v.id("scheduledReports") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    const scheduledReport = await ctx.db.get(args.scheduledReportId);
    if (!scheduledReport) return null;
    if (scheduledReport.createdBy !== userId) return null;

    const report = await ctx.db.get(scheduledReport.reportId);
    return { ...scheduledReport, reportName: report?.name, reportCategory: report?.category };
  },
});

// Internal mutation to process scheduled reports (called by cron)
export const processScheduled = internalMutation({
  handler: async (ctx) => {
    const now = Date.now();
    
    // Find all scheduled reports that are due
    const dueReports = await ctx.db
      .query("scheduledReports")
      .filter((q) => 
        q.and(
          q.eq(q.field("isActive"), true),
          q.lte(q.field("nextRun"), now)
        )
      )
      .collect();

    for (const scheduled of dueReports) {
      try {
        const nextRun = calculateNextRun(scheduled.schedule ?? "daily");

        await ctx.db.patch(scheduled._id, {
          lastRun: now,
          nextRun,
        });

        // Actually execute and email the report
        if (scheduled.recipients.length > 0) {
          await ctx.scheduler.runAfter(0, internal.reports.reportEmailer.sendScheduledReport, {
            scheduledReportId: scheduled._id,
          });
        }
      } catch (error) {
        console.error(`Failed to process scheduled report ${scheduled._id}:`, error);
      }
    }

    return { processed: dueReports.length };
  },
});

function calculateNextRun(cronExpression: string): number {
  const now = new Date();
  
  // Common patterns
  if (cronExpression === "daily") {
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(8, 0, 0, 0);
    return tomorrow.getTime();
  }
  
  if (cronExpression === "weekly") {
    const nextWeek = new Date(now);
    nextWeek.setDate(nextWeek.getDate() + 7);
    nextWeek.setHours(8, 0, 0, 0);
    return nextWeek.getTime();
  }
  
  if (cronExpression === "monthly") {
    const nextMonth = new Date(now);
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    nextMonth.setDate(1);
    nextMonth.setHours(8, 0, 0, 0);
    return nextMonth.getTime();
  }
  
  // Default to tomorrow
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(8, 0, 0, 0);
  return tomorrow.getTime();
}
