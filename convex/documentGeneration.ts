import { v } from "convex/values";
import { mutation, query, action } from "./_generated/server";
import { api } from "./_generated/api";
import { requireStaff } from "./auth";

// List generated documents
export const list = query({
  args: {},
  handler: async (ctx) => {
    const auth = await requireStaff(ctx);
    return await ctx.db
      .query("generatedDocuments")
      .filter((q) => q.eq(q.field("userId"), auth.identity.subject))
      .order("desc")
      .collect();
  },
});

// Get by matter
export const getByMatter = query({
  args: { matterId: v.id("matters") },
  handler: async (ctx, args) => {
    const auth = await requireStaff(ctx);
    return await ctx.db
      .query("generatedDocuments")
      .filter((q) =>
        q.and(
          q.eq(q.field("matterId"), args.matterId),
          q.eq(q.field("userId"), auth.identity.subject)
        )
      )
      .collect();
  },
});

// Get by client
export const getByClient = query({
  args: { clientId: v.id("clients") },
  handler: async (ctx, args) => {
    const auth = await requireStaff(ctx);
    return await ctx.db
      .query("generatedDocuments")
      .filter((q) =>
        q.and(
          q.eq(q.field("clientId"), args.clientId),
          q.eq(q.field("userId"), auth.identity.subject)
        )
      )
      .collect();
  },
});

// Get by ID
export const getById = query({
  args: { id: v.id("generatedDocuments") },
  handler: async (ctx, args) => {
    const auth = await requireStaff(ctx);
    const doc = await ctx.db.get(args.id);
    if (!doc || doc.userId !== auth.identity.subject) {
      throw new Error("Not found");
    }
    return doc;
  },
});

// Generate document
export const generate = mutation({
  args: {
    templateId: v.id("documentTemplates"),
    matterId: v.optional(v.id("matters")),
    clientId: v.optional(v.id("clients")),
    documentName: v.string(),
    generatedContent: v.string(),
    variables: v.object({}),
    generatedBy: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const userId = identity.subject;
    const docId = await ctx.db.insert("generatedDocuments", {
      userId,
      ...args,
      generatedDate: Date.now(),
      status: "draft",
    });

    // Increment template usage count
    const template = await ctx.db.get(args.templateId);
    if (template) {
      await ctx.db.patch(args.templateId, {
        usageCount: template.usageCount + 1,
      });
    }

    return docId;
  },
});

// Update document status
export const updateStatus = mutation({
  args: {
    id: v.id("generatedDocuments"),
    status: v.string(),
  },
  handler: async (ctx, args) => {
    const auth = await requireStaff(ctx);
    const doc = await ctx.db.get(args.id);
    if (!doc || doc.userId !== auth.identity.subject) {
      throw new Error("Not found");
    }
    await ctx.db.patch(args.id, { status: args.status });
  },
});

// Update document content
export const updateContent = mutation({
  args: {
    id: v.id("generatedDocuments"),
    generatedContent: v.string(),
  },
  handler: async (ctx, args) => {
    const auth = await requireStaff(ctx);
    const doc = await ctx.db.get(args.id);
    if (!doc || doc.userId !== auth.identity.subject) {
      throw new Error("Not found");
    }
    await ctx.db.patch(args.id, { generatedContent: args.generatedContent });
  },
});

// Delete document
export const remove = mutation({
  args: { id: v.id("generatedDocuments") },
  handler: async (ctx, args) => {
    const auth = await requireStaff(ctx);
    const doc = await ctx.db.get(args.id);
    if (!doc || doc.userId !== auth.identity.subject) {
      throw new Error("Not found");
    }
    await ctx.db.delete(args.id);
  },
});

// Save generated document (used by frontend)
export const save = mutation({
  args: {
    templateId: v.id("documentTemplates"),
    matterId: v.optional(v.id("matters")),
    clientId: v.optional(v.id("clients")),
    documentName: v.string(),
    generatedContent: v.string(),
    variables: v.any(),
    status: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const generatedBy = identity.email || identity.name || "Unknown";
    const userId = identity.subject;

    const docId = await ctx.db.insert("generatedDocuments", {
      userId,
      templateId: args.templateId,
      matterId: args.matterId,
      clientId: args.clientId,
      documentName: args.documentName,
      generatedContent: args.generatedContent,
      variables: args.variables,
      generatedBy,
      generatedDate: Date.now(),
      status: args.status,
    });

    // Increment template usage count
    const template = await ctx.db.get(args.templateId);
    if (template) {
      await ctx.db.patch(args.templateId, {
        usageCount: template.usageCount + 1,
      });
    }

    return docId;
  },
});

// Generate document with AI — delegates to the real AI engine in convex/ai/
export const generateWithAI: any = action({
  args: {
    templateId: v.id("documentTemplates"),
    variables: v.any(),
    clauseIds: v.array(v.id("clauseLibrary")),
    matterId: v.optional(v.id("matters")),
    clientId: v.optional(v.id("clients")),
  },
  handler: async (ctx, args): Promise<{ content: string; templateName: string }> => {
    return await ctx.runAction(api.ai.documentGeneration.generateWithAI, {
      templateId: args.templateId,
      variables: args.variables,
      clauseIds: args.clauseIds,
      matterId: args.matterId,
      clientId: args.clientId,
    });
  },
});

// Suggest variable values from context — delegates to the AI engine
export const suggestVariables: any = action({
  args: {
    templateId: v.id("documentTemplates"),
    clientId: v.optional(v.id("clients")),
    matterId: v.optional(v.id("matters")),
  },
  handler: async (ctx, args): Promise<Record<string, string>> => {
    return await ctx.runAction(api.ai.documentGeneration.suggestVariables, {
      templateId: args.templateId,
      clientId: args.clientId,
      matterId: args.matterId,
    });
  },
});
