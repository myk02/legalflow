import { internalMutation, query } from "./_generated/server";
import { v } from "convex/values";
import { Id } from "./_generated/dataModel";

export const saveMetadata = internalMutation({
  args: {
    documentId: v.id("documents"),
    metadata: v.object({
      documentType: v.string(),
      parties: v.array(
        v.object({
          name: v.string(),
          role: v.string(),
          contact: v.optional(v.string()),
          confidence: v.number(),
        })
      ),
      dates: v.object({
        execution: v.optional(v.number()),
        deadlines: v.array(
          v.object({
            date: v.number(),
            description: v.string(),
            type: v.string(),
            confidence: v.number(),
          })
        ),
        expiration: v.optional(v.number()),
      }),
      jurisdiction: v.string(),
      financialTerms: v.optional(
        v.object({
          totalValue: v.optional(v.number()),
          currency: v.string(),
          paymentSchedule: v.optional(v.string()),
          confidence: v.number(),
        })
      ),
      keyClauses: v.array(
        v.object({
          clauseType: v.string(),
          content: v.string(),
          present: v.boolean(),
          location: v.optional(v.string()),
        })
      ),
      riskFlags: v.array(
        v.object({
          severity: v.string(),
          category: v.string(),
          description: v.string(),
          recommendation: v.optional(v.string()),
          confidence: v.number(),
        })
      ),
      overallRiskScore: v.number(),
      complianceChecks: v.array(
        v.object({
          regulation: v.string(),
          status: v.string(),
          details: v.string(),
        })
      ),
      extractedText: v.optional(v.string()),
      confidence: v.number(),
      extractedAt: v.number(),
      extractedBy: v.string(),
    }),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("documentMetadata")
      .withIndex("by_document", (q) => q.eq("documentId", args.documentId))
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, args.metadata);
      return existing._id;
    } else {
      return await ctx.db.insert("documentMetadata", {
        documentId: args.documentId,
        ...args.metadata,
      });
    }
  },
});

// Tag the document so the Library's "AI analyzed" filter/KPI reflect reality.
export const markDocumentAnalyzed = internalMutation({
  args: { documentId: v.id("documents") },
  handler: async (ctx, args) => {
    const doc = await ctx.db.get(args.documentId);
    if (!doc) return;
    const tags = doc.tags ?? [];
    if (!tags.includes("analyzed")) {
      await ctx.db.patch(args.documentId, { tags: [...tags, "analyzed"] });
    }
  },
});

export const getMetadata = query({
  args: { documentId: v.id("documents") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("documentMetadata")
      .withIndex("by_document", (q) => q.eq("documentId", args.documentId))
      .first();
  },
});

export const updateMetadata = internalMutation({
  args: {
    metadataId: v.id("documentMetadata"),
    updates: v.object({
      documentType: v.optional(v.string()),
      parties: v.optional(v.array(v.any())),
      dates: v.optional(v.any()),
      jurisdiction: v.optional(v.string()),
      financialTerms: v.optional(v.any()),
      keyClauses: v.optional(v.array(v.any())),
      riskFlags: v.optional(v.array(v.any())),
      overallRiskScore: v.optional(v.number()),
      complianceChecks: v.optional(v.array(v.any())),
      reviewedBy: v.string(),
    }),
  },
  handler: async (ctx, args) => {
    const { metadataId, updates } = args;
    await ctx.db.patch(metadataId, {
      ...updates,
      reviewedAt: Date.now(),
    });
  },
});
