import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { api } from "./_generated/api";
import { assertMatterOwnership } from "./auth";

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

export const addStatusUpdate = mutation({
    args: {
        matterId: v.id("matters"),
        status: v.string(),
        description: v.string(),
        notifyClient: v.boolean(),
        nextSteps: v.optional(v.string()),
        actionItems: v.optional(v.array(v.string())),
    },
    handler: async (ctx, args) => {
        const { userId } = await assertMatterOwnership(ctx, args.matterId);

        const matter = await ctx.db.get(args.matterId);
        if (!matter) throw new Error("Matter not found");

        const client = await ctx.db.get(matter.clientId);
        if (!client) throw new Error("Client not found");

        const identity = await ctx.auth.getUserIdentity();
        const updatedBy = identity?.name || "System";

        // Store previous status
        const previousStatus = matter.status;

        const updateId = await ctx.db.insert("caseUpdates", {
            userId,
            matterId: args.matterId,
            clientId: matter.clientId,
            status: args.status,
            description: args.description,
            updatedBy,
            updatedAt: Date.now(),
            emailSent: false,
        });

        // Update the matter status
        await ctx.db.patch(args.matterId, { 
            status: args.status,
            lastActivityDate: Date.now()
        });

        // Send notification via AI-powered action if client should be notified
        if (args.notifyClient && client.email) {
            try {
                await ctx.scheduler.runAfter(0, api.email.aiActions.sendAiCaseUpdate, {
                    to: client.email,
                    clientName: client.firstName || client.name.split(' ')[0],
                    matterTitle: matter.title,
                    matterNumber: matter.caseNumber || matter._id,
                    matterType: matter.type,
                    currentStatus: args.status,
                    previousStatus: previousStatus,
                    updateDescription: args.description,
                    nextSteps: args.nextSteps,
                    actionItems: args.actionItems,
                    attorneyName: matter.assignedAttorneyId || 'Your Attorney',
                    attorneyEmail: process.env.FIRM_EMAIL || 'wrootmike@gmail.com',
                    attorneyPhone: process.env.FIRM_PHONE || '',
                    updateDate: new Date().toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                    }),
                    userId,
                });

                await ctx.db.patch(updateId, { emailSent: true });
            } catch (error) {
                console.error("Failed to send case update email:", error);
            }
        }

        return updateId;
    },
});
