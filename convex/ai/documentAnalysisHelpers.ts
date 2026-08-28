import { mutation, query } from "../_generated/server";
import { v } from "convex/values";
import { assertDocumentOwnership, assertMatterOwnership, getAuthUserId, requireActiveStaff } from "../auth";

export const saveAnalysis = mutation({
  args: {
    documentId: v.id("documents"),
    matterId: v.optional(v.id("matters")),
    analysis: v.any(),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const { userId } = await assertDocumentOwnership(ctx, args.documentId);
    if (args.matterId) {
      await assertMatterOwnership(ctx, args.matterId);
    }

    return await ctx.db.insert("documentMetadata", {
      documentId: args.documentId,
      documentType: args.analysis.documentType || "unknown",
      parties: (args.analysis.parties || []).map((p: any) => ({
        name: p.name || "",
        role: p.role || "",
        contact: p.contact || undefined,
        confidence: p.confidence || 0.5,
      })),
      dates: {
        execution: undefined,
        deadlines: (args.analysis.importantDates || []).map((d: any) => ({
          date: d.date || Date.now(),
          description: d.description || "",
          type: d.type || "deadline",
          confidence: 0.5,
        })),
        expiration: undefined,
      },
      jurisdiction: "unknown",
      keyClauses: [],
      riskFlags: (args.analysis.risks || []).map((r: any) => ({
        severity: r.severity || "medium",
        category: "general",
        description: r.description || "",
        confidence: r.confidence || 0.5,
      })),
      overallRiskScore: (args.analysis.risks || []).length > 0
        ? Math.min(10, (args.analysis.risks || []).filter((r: any) => r.severity === "high").length * 3 + (args.analysis.risks || []).filter((r: any) => r.severity === "medium").length * 1)
        : 1,
      complianceChecks: [],
      // AI models return confidence as a 0-1 fraction while the UI expects
      // 0-100 — normalize here so every consumer sees one unit.
      confidence: normalizeConfidence(args.analysis.confidence),
      extractedAt: Date.now(),
      extractedBy: userId,
    });
  },
});

function normalizeConfidence(value: unknown): number {
  const n = typeof value === "number" && Number.isFinite(value) ? value : 0.5;
  const pct = n <= 1 ? n * 100 : n;
  return Math.max(0, Math.min(100, Math.round(pct)));
}

export const getAnalysis = query({
  args: {
    documentId: v.id("documents"),
  },
  handler: async (ctx, args) => {
    await assertDocumentOwnership(ctx, args.documentId);

    return await ctx.db
      .query("documentMetadata")
      .withIndex("by_document", (q) => q.eq("documentId", args.documentId))
      .order("desc")
      .first();
  },
});

export const getAnalysesForMatter = query({
  args: {
    matterId: v.id("matters"),
  },
  handler: async (ctx, args) => {
    await assertMatterOwnership(ctx, args.matterId);

    const docs = await ctx.db
      .query("documents")
      .withIndex("by_matterId", (q) => q.eq("matterId", args.matterId))
      .collect();

    const analyses = [];
    for (const doc of docs) {
      const meta = await ctx.db
        .query("documentMetadata")
        .withIndex("by_document", (q) => q.eq("documentId", doc._id))
        .first();
      if (meta) analyses.push(meta);
    }
    return analyses;
  },
});
