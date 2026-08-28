import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getAuthUserId, requireStaff } from "./auth";

// Get metadata for a specific document
export const getByDocument = query({
  args: { documentId: v.id("documents") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const document = await ctx.db.get(args.documentId);
    if (!document || document.userId !== userId) {
      return null;
    }
    return await ctx.db
      .query("documentMetadata")
      .withIndex("by_document", (q) => q.eq("documentId", args.documentId))
      .first();
  },
});

// Get all documents with metadata
export const listAllWithMetadata = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    return await ctx.db.query("documentMetadata").collect();
  },
});

// Get high-risk documents
export const getHighRiskDocuments = query({
  args: { minRiskScore: v.optional(v.number()) },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const threshold = args.minRiskScore ?? 7;
    const allMetadata = await ctx.db.query("documentMetadata").collect();
    return allMetadata.filter((meta) => meta.overallRiskScore >= threshold);
  },
});

// Get documents pending review (high confidence but not reviewed)
export const getPendingReview = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const allMetadata = await ctx.db.query("documentMetadata").collect();
    return allMetadata.filter((meta) => !meta.reviewedBy && meta.confidence < 85);
  },
});

// Update metadata after user review/correction
export const updateAfterReview = mutation({
  args: {
    metadataId: v.id("documentMetadata"),
    documentType: v.optional(v.string()),
    parties: v.optional(v.any()),
    dates: v.optional(v.any()),
    jurisdiction: v.optional(v.string()),
    financialTerms: v.optional(v.any()),
    keyClauses: v.optional(v.any()),
    riskFlags: v.optional(v.any()),
    overallRiskScore: v.optional(v.number()),
    complianceChecks: v.optional(v.any()),
    reviewedBy: v.string(),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const { metadataId, reviewedBy, ...updates } = args;

    // Remove undefined values
    const cleanUpdates = Object.fromEntries(
      Object.entries(updates).filter(([_, value]) => value !== undefined)
    );

    await ctx.db.patch(metadataId, {
      ...cleanUpdates,
      reviewedBy,
      reviewedAt: Date.now(),
    });

    return metadataId;
  },
});

// Delete metadata
export const remove = mutation({
  args: { metadataId: v.id("documentMetadata") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    await ctx.db.delete(args.metadataId);
  },
});

// Get compliance summary across all documents
export const getComplianceSummary = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const allMetadata = await ctx.db.query("documentMetadata").collect();

    const summary = {
      totalDocuments: allMetadata.length,
      compliant: 0,
      nonCompliant: 0,
      needsReview: 0,
      byRegulation: {} as Record<string, { compliant: number; nonCompliant: number; needsReview: number }>,
    };

    allMetadata.forEach((meta) => {
      meta.complianceChecks.forEach((check) => {
        const regulation = check.regulation ?? "unknown";
        if (!summary.byRegulation[regulation]) {
          summary.byRegulation[regulation] = {
            compliant: 0,
            nonCompliant: 0,
            needsReview: 0,
          };
        }

        if (check.status === "compliant") {
          summary.compliant++;
          summary.byRegulation[regulation].compliant++;
        } else if (check.status === "non_compliant") {
          summary.nonCompliant++;
          summary.byRegulation[regulation].nonCompliant++;
        } else {
          summary.needsReview++;
          summary.byRegulation[regulation].needsReview++;
        }
      });
    });

    return summary;
  },
});

// Get risk distribution
export const getRiskDistribution = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const allMetadata = await ctx.db.query("documentMetadata").collect();

    const distribution = {
      low: 0, // 0-3
      medium: 0, // 4-6
      high: 0, // 7-8
      critical: 0, // 9-10
    };

    allMetadata.forEach((meta) => {
      const score = meta.overallRiskScore;
      if (score <= 3) distribution.low++;
      else if (score <= 6) distribution.medium++;
      else if (score <= 8) distribution.high++;
      else distribution.critical++;
    });

    return distribution;
  },
});

// Search extracted text
export const searchExtractedText = query({
  args: { searchTerm: v.string() },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const allMetadata = await ctx.db.query("documentMetadata").collect();
    const term = args.searchTerm.toLowerCase();

    return allMetadata.filter((meta) => {
      const text = meta.extractedText?.toLowerCase() || "";
      return text.includes(term);
    });
  },
});
