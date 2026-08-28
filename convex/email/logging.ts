import { v } from "convex/values";
import { mutation } from "../_generated/server";
import { requireStaff } from "../auth";

/**
 * Shared logging helper for email sends.
 *
 * Use this from actions via `ctx.runMutation(api.email.logging.logEmailSend, ...)`.
 */
export const logEmailSend = mutation({
  args: {
    clientId: v.optional(v.id("clients")),
    matterId: v.optional(v.id("matters")),
    subject: v.string(),
    content: v.string(),
    sentTo: v.string(),
    status: v.union(v.literal("sent"), v.literal("failed")),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    return await ctx.db.insert("communicationLog", {
      clientId: args.clientId,
      matterId: args.matterId,
      type: "email",
      subject: args.subject,
      content: args.content,
      sentBy: identity.email || identity.subject,
      sentTo: args.sentTo,
      sentDate: Date.now(),
      status: args.status,
      automationRuleId: undefined,
    });
  },
});
