import { mutation, query, internalQuery } from "../_generated/server";
import { v } from "convex/values";
import { assertMatterOwnership, getAuthUserId, requireActiveStaff } from "../auth";

export const savePrediction = mutation({
  args: {
    matterId: v.id("matters"),
    analysis: v.any(),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const { userId } = await assertMatterOwnership(ctx, args.matterId);

    return await ctx.db.insert("predictions", {
      userId,
      matterId: args.matterId,
      predictionType: "matter_outcome",
      prediction: JSON.stringify(args.analysis),
      confidence: args.analysis.confidence || 0.5,
      factors: (args.analysis.riskFactors || []).map((r: any) => ({
        factor: r.factor,
        weight: r.severity === "high" ? 0.8 : r.severity === "medium" ? 0.5 : 0.3,
        impact: r.impact,
      })),
      modelVersion: "gpt-4-turbo-preview",
      generatedDate: Date.now(),
    });
  },
});

export const getLatestPrediction = query({
  args: {
    matterId: v.id("matters"),
  },
  handler: async (ctx, args) => {
    await assertMatterOwnership(ctx, args.matterId);

    const prediction = await ctx.db
      .query("predictions")
      .filter((q) => q.eq(q.field("matterId"), args.matterId))
      .order("desc")
      .first();

    if (!prediction) return null;

    try {
      return {
        ...prediction,
        analysis: prediction.prediction ? JSON.parse(prediction.prediction) : null,
      };
    } catch {
      return prediction;
    }
  },
});

export const calculateProfitability = query({
  args: {
    matterId: v.id("matters"),
  },
  handler: async (ctx, args) => {
    const { matter } = await assertMatterOwnership(ctx, args.matterId);

    const timeEntries = await ctx.db
      .query("timeEntries")
      .filter((q) => q.eq(q.field("matterId"), args.matterId))
      .collect();

    const totalHours = timeEntries.reduce((sum, entry) => sum + entry.duration, 0) / 60;
    const billedAmount = timeEntries.reduce(
      (sum, entry) => sum + (entry.duration / 60) * entry.billableRate,
      0
    );
    const billedEntries = timeEntries.filter((e) => e.billed);
    const unbilledAmount = timeEntries
      .filter((e) => !e.billed)
      .reduce((sum, entry) => sum + (entry.duration / 60) * entry.billableRate, 0);

    const invoices = await ctx.db
      .query("invoices")
      .filter((q) => q.eq(q.field("matterId"), args.matterId))
      .collect();

    const totalInvoiced = invoices.reduce((sum, inv) => sum + inv.total, 0);
    const totalPaid = invoices
      .filter((inv) => inv.status === "paid")
      .reduce((sum, inv) => sum + inv.total, 0);
    const outstanding = totalInvoiced - totalPaid;

    return {
      totalHours,
      billedAmount,
      unbilledAmount,
      totalInvoiced,
      totalPaid,
      outstanding,
      collectionRate: totalInvoiced > 0 ? (totalPaid / totalInvoiced) * 100 : 0,
      billingRate: matter.billingRate || 350,
      efficiency: billedEntries.length / (timeEntries.length || 1) * 100,
    };
  },
});

export const findSimilarCases = query({
  args: {
    matterId: v.id("matters"),
  },
  handler: async (ctx, args) => {
    const { userId, matter } = await assertMatterOwnership(ctx, args.matterId);

    const similarMatters = await ctx.db
      .query("matters")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .filter((q) =>
        q.and(
          q.eq(q.field("practiceArea"), matter.practiceArea),
          q.eq(q.field("type"), matter.type),
          q.neq(q.field("_id"), args.matterId)
        )
      )
      .take(5);

    const results = [];
    for (const similar of similarMatters) {
      const duration = similar.closeDate
        ? (similar.closeDate - similar.openDate) / (1000 * 60 * 60 * 24)
        : null;

      const entries = await ctx.db
        .query("timeEntries")
        .filter((q) => q.eq(q.field("matterId"), similar._id))
        .collect();

      const totalBilled = entries.reduce(
        (sum, e) => sum + (e.duration / 60) * e.billableRate,
        0
      );

      results.push({
        matterId: similar._id,
        title: similar.title,
        status: similar.status,
        durationDays: duration,
        totalBilled,
        openDate: similar.openDate,
        closeDate: similar.closeDate,
      });
    }

    return results;
  },
});

export const getMatter = internalQuery({
  args: { matterId: v.id("matters") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.matterId);
  },
});

export const getTimeEntries = internalQuery({
  args: { matterId: v.id("matters") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("timeEntries")
      .filter((q) => q.eq(q.field("matterId"), args.matterId))
      .collect();
  },
});

export const getDocuments = internalQuery({
  args: { matterId: v.id("matters") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("documents")
      .filter((q) => q.eq(q.field("matterId"), args.matterId))
      .collect();
  },
});

export const getTasks = internalQuery({
  args: { matterId: v.id("matters") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("tasks")
      .filter((q) => q.eq(q.field("matterId"), args.matterId))
      .collect();
  },
});

export const generateInsights = mutation({
  args: {
    matterId: v.id("matters"),
    userId: v.string(),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const authUserId = await getAuthUserId(ctx);
    if (!authUserId || args.userId !== authUserId) {
      throw new Error("Forbidden");
    }
    await assertMatterOwnership(ctx, args.matterId);

    const profitability = await ctx.db
      .query("timeEntries")
      .filter((q) => q.eq(q.field("matterId"), args.matterId))
      .collect();

    const totalHours = profitability.reduce((sum, e) => sum + e.duration, 0) / 60;
    const unbilled = profitability.filter((e) => !e.billed).length;

    const insights = [];

    if (unbilled > 5) {
      insights.push(
        await ctx.db.insert("aiInsights", {
          userId: args.userId,
          type: "matter_billing",
          priority: "medium",
          title: `${unbilled} unbilled time entries for this matter`,
          description: `Review and invoice ${unbilled} time entries totaling ${totalHours.toFixed(1)} hours.`,
          actionable: true,
          actionUrl: `/matters/${args.matterId}`,
          actionLabel: "Review Matter",
          metadata: { matterId: args.matterId, unbilledCount: unbilled },
          dismissed: false,
          createdAt: Date.now(),
        })
      );
    }

    return insights;
  },
});
