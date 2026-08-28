import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { api } from "./_generated/api";
import { Doc } from "./_generated/dataModel";
import { requireStaff, getAuthUserId } from "./auth";

async function assertMatterOwnership(ctx: Parameters<typeof requireStaff>[0], matterId: string) {
    const auth = await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const matter = await ctx.db.get(matterId as any) as Doc<"matters"> | null;
    if (!matter || matter.userId !== userId) {
        throw new Error("Not authorized to access this matter");
    }
    return { auth, userId: userId!, matter };
}

// Get all notes for a matter
export const listByMatter = query({
    args: { matterId: v.id("matters") },
    handler: async (ctx, args) => {
        await assertMatterOwnership(ctx, args.matterId);
        return await ctx.db
            .query("caseUpdates")
            .withIndex("by_matter", (q) => q.eq("matterId", args.matterId))
            .order("desc")
            .collect();
    },
});

// Add a new note to a case
export const addNote = mutation({
    args: {
        matterId: v.id("matters"),
        noteContent: v.string(),
        notifyClient: v.boolean(),
        isImportant: v.optional(v.boolean()),
        nextSteps: v.optional(v.string()),
        actionItems: v.optional(v.array(v.string())),
    },
    handler: async (ctx, args) => {
        const { userId, matter } = await assertMatterOwnership(ctx, args.matterId);

        const client = await ctx.db.get(matter.clientId);
        if (!client) throw new Error("Client not found");

        const identity = await ctx.auth.getUserIdentity();
        const updatedBy = identity?.name || "Staff";

        const updateId = await ctx.db.insert("caseUpdates", {
            userId,
            matterId: args.matterId,
            clientId: matter.clientId,
            status: matter.status,
            description: args.noteContent,
            updatedBy,
            updatedAt: Date.now(),
            emailSent: false,
        });

        // Update matter's last activity date
        await ctx.db.patch(args.matterId, { 
            lastActivityDate: Date.now()
        });

        // Send notification via Resend if client should be notified
        if (args.notifyClient && client.email) {
            try {
                await ctx.scheduler.runAfter(0, api.email.actions.sendCaseUpdateToClient as any, {
                    clientFirstName: client.firstName || client.name.split(' ')[0],
                    clientFullName: client.name,
                    clientEmail: client.email,
                    matterNumber: matter.caseNumber || matter._id,
                    matterType: matter.type,
                    matterTitle: matter.title,
                    currentStatus: matter.status,
                    updateType: 'new_note' as const,
                    updateContent: args.noteContent,
                    nextSteps: args.nextSteps,
                    actionItems: args.actionItems,
                    upcomingDeadlines: [],
                    courtDates: [],
                    attorneyName: matter.assignedAttorneyId || 'Your Attorney',
                    attorneyEmail: process.env.FIRM_EMAIL || 'wrootmike@gmail.com',
                    attorneyPhone: process.env.FIRM_PHONE || '',
                    matterId: matter._id,
                    updateDate: new Date().toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                    }),
                });

                await ctx.db.patch(updateId, { emailSent: true });
            } catch (error) {
                console.error("Failed to send case note email:", error);
            }
        }

        return updateId;
    },
});

// Delete a note
export const deleteNote = mutation({
    args: { id: v.id("caseUpdates") },
    handler: async (ctx, args) => {
        await requireStaff(ctx);
        const userId = await getAuthUserId(ctx);
        const note = await ctx.db.get(args.id);
        if (!note) throw new Error("Note not found");
        if (note.userId !== userId) {
            throw new Error("Not authorized to delete this note");
        }
        await ctx.db.delete(args.id);
        return { success: true };
    },
});
