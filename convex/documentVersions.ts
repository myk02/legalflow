import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { Id } from "./_generated/dataModel";
import { requireStaff, requireActiveStaff, getAuthUserId } from "./auth";

// Create a new version when uploading a file
export const createVersion = mutation({
    args: {
        documentId: v.id("documents"),
        storageId: v.string(),
        fileSize: v.number(),
        changeNotes: v.optional(v.string()),
    },
    handler: async (ctx, args) => {
        await requireActiveStaff(ctx);
        const userId = await getAuthUserId(ctx);

        const document = await ctx.db.get(args.documentId);
        if (!document) {
            throw new Error("Document not found");
        }
        if (document.userId !== userId) {
            throw new Error("Not authorized to version this document");
        }

        const url = await ctx.storage.getUrl(args.storageId as any);
        if (!url) {
            throw new Error("Uploaded file could not be resolved");
        }

        const newVersionNumber = document.version + 1;

        // Snapshot the outgoing file as an immutable historical entry.
        await ctx.db.insert("documentVersions", {
            userId: userId!,
            documentId: args.documentId,
            version: document.version,
            content: document.storageUrl ?? "",
            changes: args.changeNotes ? `Superseded: ${args.changeNotes}` : "Superseded by newer upload",
            createdBy: userId!,
            createdAt: Date.now(),
        });

        await ctx.db.insert("documentVersions", {
            userId: userId!,
            documentId: args.documentId,
            version: newVersionNumber,
            content: url,
            changes: args.changeNotes,
            createdBy: userId!,
            createdAt: Date.now(),
        });

        await ctx.db.patch(args.documentId, {
            version: newVersionNumber,
            storageUrl: url,
            storageId: args.storageId,
        });

        return { versionNumber: newVersionNumber };
    },
});

// Get all versions of a document
export const listVersions = query({
    args: {
        documentId: v.id("documents"),
    },
    handler: async (ctx, args) => {
        return await ctx.db
            .query("documentVersions")
            .withIndex("by_document", (q) => q.eq("documentId", args.documentId))
            .order("desc")
            .collect();
    },
});

// Restore a previous version
export const restoreVersion = mutation({
    args: {
        documentId: v.id("documents"),
        versionNumber: v.number(),
    },
    handler: async (ctx, args) => {
        await requireActiveStaff(ctx);
        const userId = await getAuthUserId(ctx);

        const version = await ctx.db
            .query("documentVersions")
            .withIndex("by_document", (q) => q.eq("documentId", args.documentId))
            .filter((q) => q.eq(q.field("version"), args.versionNumber))
            .first();

        if (!version) {
            throw new Error("Version not found");
        }

        const document = await ctx.db.get(args.documentId);
        if (!document) {
            throw new Error("Document not found");
        }
        if (document.userId !== userId) {
            throw new Error("Not authorized to restore this document");
        }

        await ctx.db.insert("documentVersions", {
            userId: userId!,
            documentId: args.documentId,
            version: document.version + 1,
            content: document.storageUrl,
            changes: `Restored from version ${args.versionNumber}`,
            createdBy: userId!,
            createdAt: Date.now(),
        });

        await ctx.db.patch(args.documentId, {
            version: document.version + 1,
            storageUrl: version.content,
        });

        return { success: true, newVersion: document.version + 1 };
    },
});

// Delete a specific version
export const deleteVersion = mutation({
    args: {
        versionId: v.id("documentVersions"),
    },
    handler: async (ctx, args) => {
        await requireStaff(ctx);

        const version = await ctx.db.get(args.versionId);
        if (!version) {
            throw new Error("Version not found");
        }

        const allVersions = await ctx.db
            .query("documentVersions")
            .withIndex("by_document", (q) => q.eq("documentId", version.documentId))
            .collect();

        if (allVersions.length <= 1) {
            throw new Error("Cannot delete the only version");
        }

        await ctx.db.delete(args.versionId);
        return { success: true };
    },
});
