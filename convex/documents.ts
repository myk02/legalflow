import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireStaff, requireActiveStaff, getAuthUserId } from "./auth";
import { auditServerEvent } from "./lib/serverAudit";

// Generate upload URL for file storage
export const generateUploadUrl = mutation(async (ctx) => {
  await requireActiveStaff(ctx);
  return await ctx.storage.generateUploadUrl();
});

export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    return await ctx.db
      .query("documents")
      .withIndex("by_user", (q) => q.eq("userId", userId!))
      .collect();
  },
});

export const getById = query({
  args: { id: v.id("documents") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const doc = await ctx.db.get(args.id);
    if (!doc || doc.userId !== userId) {
      return null;
    }
    return doc;
  },
});

export const listByMatter = query({
  args: { matterId: v.id("matters") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    return await ctx.db
      .query("documents")
      .withIndex("by_user", (q) => q.eq("userId", userId!))
      .filter((q) => q.eq(q.field("matterId"), args.matterId))
      .collect();
  },
});

export const listByClient = query({
  args: { clientId: v.id("clients") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    return await ctx.db
      .query("documents")
      .withIndex("by_user", (q) => q.eq("userId", userId!))
      .filter((q) => q.eq(q.field("clientId"), args.clientId))
      .collect();
  },
});

export const create = mutation({
  args: {
    matterId: v.optional(v.id("matters")),
    clientId: v.optional(v.id("clients")),
    fileName: v.string(),
    fileType: v.string(),
    uploadedBy: v.string(),
    tags: v.array(v.string()),
    storageId: v.optional(v.string()), // Convex storage ID
    storageUrl: v.optional(v.string()), // Optional resolved URL; auto-resolved from storageId if provided
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);

    // Resolve storage URL from storageId if provided
    let actualStorageUrl = args.storageUrl;
    if (args.storageId) {
      const url = await ctx.storage.getUrl(args.storageId as any);
      if (url) {
        actualStorageUrl = url;
      }
    }

    const documentId = await ctx.db.insert("documents", {
      ...args,
      userId: userId!,
      storageUrl: actualStorageUrl,
      uploadDate: Date.now(),
      version: 1,
    });
    return documentId;
  },
});

// Get document URL for a document you own (resolves its stored blob)
export const getDocumentUrl = query({
  args: { id: v.id("documents") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const doc = await ctx.db.get(args.id);
    if (!doc || doc.userId !== userId) {
      throw new Error("Not authorized to access this document");
    }
    const storageId = (doc as { storageId?: string }).storageId;
    if (!storageId) return null;
    return await ctx.storage.getUrl(storageId as any);
  },
});

export const update = mutation({
  args: {
    id: v.id("documents"),
    fileName: v.optional(v.string()),
    tags: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const { id, ...updates } = args;
    const doc = await ctx.db.get(id);
    if (!doc || doc.userId !== userId) {
      throw new Error("Not authorized to update this document");
    }
    await ctx.db.patch(id, updates);
    return id;
  },
});

export const delete_ = mutation({
  args: { id: v.id("documents") },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);

    // Check if document exists and belongs to user
    const document = await ctx.db.get(args.id);
    if (!document) {
      console.warn(`Document ${args.id} not found, skipping deletion`);
      return { success: false, message: "Document not found" };
    }
    if (document.userId !== userId) {
      throw new Error("Not authorized to delete this document");
    }

    // Remove the stored blob so files don't linger in storage after deletion.
    const storageId = (document as any).storageId;
    if (storageId) {
      try {
        await ctx.storage.delete(storageId);
      } catch (error) {
        console.warn(`Failed to delete storage blob ${storageId}:`, error);
      }
    }

    await ctx.db.delete(args.id);
    await auditServerEvent(ctx, {
      userId,
      activityType: "data_delete",
      entityType: "document",
      entityId: args.id,
      entityName: document.fileName,
      action: "deleteDocument",
    });
    return { success: true, message: "Document deleted successfully" };
  },
});

export const search = query({
  args: { searchTerm: v.string() },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const documents = await ctx.db
      .query("documents")
      .withIndex("by_user", (q) => q.eq("userId", userId!))
      .collect();
    const term = args.searchTerm.toLowerCase();
    return documents.filter(
      (doc) =>
        (doc.fileName ?? "").toLowerCase().includes(term) ||
        doc.tags.some((tag) => tag.toLowerCase().includes(term))
    );
  },
});

export const toggleFavorite = mutation({
  args: { id: v.id("documents") },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const doc = await ctx.db.get(args.id);
    if (!doc || doc.userId !== userId) {
      throw new Error("Not authorized");
    }
    const newFavoriteStatus = !doc.isFavorite;
    await ctx.db.patch(args.id, { isFavorite: newFavoriteStatus });
    return { isFavorite: newFavoriteStatus };
  },
});
