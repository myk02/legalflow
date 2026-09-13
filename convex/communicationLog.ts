import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { Id } from "./_generated/dataModel";
import { requireStaff } from "./auth";

/**
 * Manual comms-log form API (session-derived `sentBy`).
 * Canonical reads + system writes live in communications.ts;
 * this module stays for the client-detail log form (different writer
 * contract: no caller-supplied sentBy). Do not add a third writer.
 */

export const create = mutation({
    args: {
        clientId: v.optional(v.id("clients")),
        matterId: v.optional(v.id("matters")),
        type: v.string(),
        subject: v.string(),
        content: v.string(),
        sentTo: v.string(),
    },
    handler: async (ctx, args) => {
        const auth = await requireStaff(ctx);

        return await ctx.db.insert("communicationLog", {
            ...args,
            sentBy: auth.identity.email || auth.identity.subject,
            sentDate: Date.now(),
            status: "sent",
        });
    },
});

export const listByClient = query({
    args: { clientId: v.id("clients") },
    handler: async (ctx, args) => {
        await requireStaff(ctx);
        return await ctx.db
            .query("communicationLog")
            .withIndex("by_clientId", (q) => q.eq("clientId", args.clientId))
            .order("desc")
            .collect();
    },
});

export const listByMatter = query({
    args: { matterId: v.id("matters") },
    handler: async (ctx, args) => {
        await requireStaff(ctx);
        return await ctx.db
            .query("communicationLog")
            .withIndex("by_matterId", (q) => q.eq("matterId", args.matterId))
            .order("desc")
            .collect();
    },
});
