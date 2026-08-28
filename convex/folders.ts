import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { api } from "./_generated/api";
import { Id } from "./_generated/dataModel";
import { requireStaff, getAuthUserId } from "./auth";

// Create a new folder
export const createFolder = mutation({
    args: {
        name: v.string(),
        parentFolderId: v.optional(v.id("documents")),
        matterId: v.optional(v.id("matters")),
        clientId: v.optional(v.id("clients")),
    },
    handler: async (ctx, args) => {
        await requireStaff(ctx);
        const userId = await getAuthUserId(ctx);

        let folderPath = args.name;
        if (args.parentFolderId) {
            const parent = await ctx.db.get(args.parentFolderId);
            if (parent && parent.folderPath) {
                folderPath = `${parent.folderPath}/${args.name}`;
            }
        }

        return await ctx.db.insert("documents", {
            userId: userId!,
            fileName: args.name,
            fileType: "folder",
            uploadDate: Date.now(),
            uploadedBy: userId!,
            tags: [],
            version: 1,
            storageUrl: "",
            isFolder: true,
            parentFolderId: args.parentFolderId,
            folderPath,
            matterId: args.matterId,
            clientId: args.clientId,
        });
    },
});

// Get folders and files in a specific folder
export const listByFolder = query({
    args: {
        parentFolderId: v.optional(v.id("documents")),
    },
    handler: async (ctx, args) => {
        if (args.parentFolderId) {
            return await ctx.db
                .query("documents")
                .filter((q) => q.eq(q.field("parentFolderId"), args.parentFolderId))
                .order("desc")
                .collect();
        } else {
            // Root level - no parent
            return await ctx.db
                .query("documents")
                .filter((q) => q.eq(q.field("parentFolderId"), undefined))
                .order("desc")
                .collect();
        }
    },
});

// Move document/folder to another folder
export const moveToFolder = mutation({
    args: {
        documentId: v.id("documents"),
        newParentFolderId: v.optional(v.id("documents")),
    },
    handler: async (ctx, args) => {
        await requireStaff(ctx);
        const userId = await getAuthUserId(ctx);

        const doc = await ctx.db.get(args.documentId);
        if (!doc) {
            throw new Error("Document not found");
        }
        if (doc.userId !== userId) {
            throw new Error("Not authorized");
        }

        let newFolderPath = doc.fileName;
        if (args.newParentFolderId) {
            const parent = await ctx.db.get(args.newParentFolderId);
            if (parent && parent.folderPath) {
                newFolderPath = `${parent.folderPath}/${doc.fileName}`;
            }
        }

        await ctx.db.patch(args.documentId, {
            parentFolderId: args.newParentFolderId,
            folderPath: newFolderPath,
        });

        return { success: true };
    },
});

// Rename folder
export const renameFolder = mutation({
    args: {
        folderId: v.id("documents"),
        newName: v.string(),
    },
    handler: async (ctx, args) => {
        await requireStaff(ctx);
        const userId = await getAuthUserId(ctx);

        const folder = await ctx.db.get(args.folderId);
        if (!folder || !folder.isFolder) {
            throw new Error("Folder not found");
        }
        if (folder.userId !== userId) {
            throw new Error("Not authorized");
        }

        let newFolderPath = args.newName;
        if (folder.parentFolderId) {
            const parent = await ctx.db.get(folder.parentFolderId);
            if (parent && parent.folderPath) {
                newFolderPath = `${parent.folderPath}/${args.newName}`;
            }
        }

        await ctx.db.patch(args.folderId, {
            fileName: args.newName,
            folderPath: newFolderPath,
        });

        return { success: true };
    },
});

// Delete folder (and optionally its contents)
export const deleteFolder = mutation({
    args: {
        folderId: v.id("documents"),
        deleteContents: v.boolean(),
    },
    handler: async (ctx, args) => {
        await requireStaff(ctx);
        const userId = await getAuthUserId(ctx);

        const folder = await ctx.db.get(args.folderId);
        if (!folder || !folder.isFolder) {
            throw new Error("Folder not found");
        }
        if (folder.userId !== userId) {
            throw new Error("Not authorized");
        }

        if (args.deleteContents) {
            const contents = await ctx.db
                .query("documents")
                .filter((q) => q.eq(q.field("parentFolderId"), args.folderId))
                .collect();

            for (const item of contents) {
                if (item.isFolder) {
                    await ctx.runMutation(api.folders.deleteFolder, {
                        folderId: item._id,
                        deleteContents: true,
                    });
                } else {
                    await ctx.db.delete(item._id);
                }
            }
        } else {
            const contents = await ctx.db
                .query("documents")
                .filter((q) => q.eq(q.field("parentFolderId"), args.folderId))
                .collect();

            for (const item of contents) {
                await ctx.db.patch(item._id, {
                    parentFolderId: folder.parentFolderId,
                });
            }
        }

        await ctx.db.delete(args.folderId);
        return { success: true };
    },
});
