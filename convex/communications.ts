import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireStaff, getAuthUserId } from "./auth";
import { canAccessUser } from "./lib/firmScope";
import { resolveTemplate } from "./templateEngine";

/**
 * CANONICAL comms module (Phase 3d).
 * - Reads: list / getByClient / getByMatter / getRecent.
 * - System writes: create (called by email actions + document delivery).
 * - Manual writes live in communicationLog.ts (session-derived sentBy form API).
 * - Template rendering uses templateEngine.resolveTemplate (conditionals +
 *   variables). The old local interpolate was a naive subset — removed.
 */

const renderVars = (vars: Record<string, unknown>): Record<string, string> =>
  Object.fromEntries(Object.entries(vars).map(([k, val]) => [k, String(val ?? "")]));

export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    return await ctx.db.query("communicationLog").order("desc").take(200);
  },
});

export const getByClient = query({
  args: { clientId: v.id("clients") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const client = await ctx.db.get(args.clientId);
    if (!client || !(await canAccessUser(ctx, userId, client.userId))) {
      throw new Error("Client not found");
    }
    return await ctx.db
      .query("communicationLog")
      .withIndex("by_clientId", (q) => q.eq("clientId", args.clientId))
      .order("desc")
      .collect();
  },
});

export const getByMatter = query({
  args: { matterId: v.id("matters") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const matter = await ctx.db.get(args.matterId);
    if (!matter || !(await canAccessUser(ctx, userId, matter.userId))) {
      throw new Error("Matter not found");
    }
    return await ctx.db
      .query("communicationLog")
      .withIndex("by_matterId", (q) => q.eq("matterId", args.matterId))
      .order("desc")
      .collect();
  },
});

export const getRecent = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const limit = args.limit || 50;
    return await ctx.db
      .query("communicationLog")
      .order("desc")
      .take(limit);
  },
});

export const create = mutation({
  args: {
    clientId: v.optional(v.id("clients")),
    matterId: v.optional(v.id("matters")),
    type: v.string(),
    subject: v.string(),
    content: v.string(),
    sentBy: v.string(),
    sentTo: v.string(),
    automationRuleId: v.optional(v.id("automationRules")),
  },
  handler: async (ctx, args) => {
    const auth = await requireStaff(ctx);
    return await ctx.db.insert("communicationLog", {
      ...args,
      sentDate: Date.now(),
      status: "sent",
    });
  },
});

export const updateStatus = mutation({
  args: {
    id: v.id("communicationLog"),
    status: v.string(),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    await ctx.db.patch(args.id, { status: args.status });
  },
});

export const sendFromTemplate = mutation({
  args: {
    templateId: v.id("emailTemplates"),
    to: v.string(),
    variables: v.object({}),
    clientId: v.optional(v.id("clients")),
    matterId: v.optional(v.id("matters")),
    sentBy: v.string(),
  },
  handler: async (ctx, args) => {
    const auth = await requireStaff(ctx);
    const tpl = await ctx.db.get(args.templateId);
    if (!tpl) throw new Error("Template not found");
    const vars = renderVars(args.variables);
    const subject = resolveTemplate(tpl.subject ?? "", vars);
    const content = resolveTemplate(tpl.body ?? "", vars);

    // NOTE: logs intent only — mutations cannot reach the network.
    // Delivery must go through the email actions (Resend). Status stays
    // "queued" until an email action sends and flips it via updateStatus.
    const commId = await ctx.db.insert("communicationLog", {
      clientId: args.clientId,
      matterId: args.matterId,
      type: "email",
      subject,
      content,
      sentBy: args.sentBy,
      sentTo: args.to,
      sentDate: Date.now(),
      status: "queued",
      automationRuleId: undefined,
    });

    // Increment template usage
    await ctx.db.patch(args.templateId, { usageCount: (tpl.usageCount ?? 0) + 1 });

    return commId;
  },
});

export const bulkSendFromTemplate = mutation({
  args: {
    templateId: v.id("emailTemplates"),
    recipients: v.array(v.object({
      to: v.string(),
      variables: v.object({}),
      clientId: v.optional(v.id("clients")),
      matterId: v.optional(v.id("matters")),
    })),
    sentBy: v.string(),
    automationRuleId: v.optional(v.id("automationRules")),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const tpl = await ctx.db.get(args.templateId);
    if (!tpl) throw new Error("Template not found");

    for (const r of args.recipients) {
      const subject = resolveTemplate(tpl.subject ?? "", renderVars(r.variables));
      const content = resolveTemplate(tpl.body ?? "", renderVars(r.variables));
      await ctx.db.insert("communicationLog", {
        clientId: r.clientId,
        matterId: r.matterId,
        type: "email",
        subject,
        content,
        sentBy: args.sentBy,
        sentTo: r.to,
        sentDate: Date.now(),
        status: "queued",
        automationRuleId: args.automationRuleId,
      });
    }

    await ctx.db.patch(args.templateId, { usageCount: (tpl.usageCount ?? 0) + args.recipients.length });
    return { count: args.recipients.length };
  },
});
