import { internalQuery, internalMutation, query } from "../_generated/server";
import { v } from "convex/values";

export const getClient = internalQuery({
  args: { clientId: v.id("clients") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.clientId);
  },
});

export const getMatter = internalQuery({
  args: { matterId: v.id("matters") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.matterId);
  },
});

export const getTimeEntries = internalQuery({
  args: { matterId: v.id("matters") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("timeEntries")
      .filter((q) => q.eq(q.field("matterId"), args.matterId))
      .collect();
  },
});

export const getTasks = internalQuery({
  args: { matterId: v.id("matters") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("tasks")
      .filter((q) => q.eq(q.field("matterId"), args.matterId))
      .collect();
  },
});

export const logConversation = internalMutation({
  args: {
    clientId: v.id("clients"),
    matterId: v.optional(v.id("matters")),
    question: v.string(),
    response: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("communicationLog", {
      clientId: args.clientId,
      matterId: args.matterId,
      type: "chatbot",
      subject: "Client Portal Chat",
      content: `Client: ${args.question}\n\nBot: ${args.response}`,
      sentBy: "AI Chatbot",
      sentTo: args.clientId,
      sentDate: Date.now(),
      status: "completed",
    });
  },
});

export const getConversationHistory = query({
  args: {
    clientId: v.id("clients"),
    matterId: v.optional(v.id("matters")),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    let query = ctx.db
      .query("communicationLog")
      .filter((q) =>
        q.and(
          q.eq(q.field("clientId"), args.clientId),
          q.eq(q.field("type"), "chatbot")
        )
      );

    if (args.matterId) {
      query = query.filter((q) => q.eq(q.field("matterId"), args.matterId));
    }

    const history = await query
      .order("desc")
      .take(args.limit || 10);

    return history.map(h => ({
      id: h._id,
      content: h.content,
      timestamp: h.sentDate,
    }));
  },
});

export const getSuggestedQuestions = query({
  args: {
    matterId: v.id("matters"),
  },
  handler: async (ctx, args) => {
    const matter = await ctx.db.get(args.matterId);
    if (!matter) return [];

    const baseQuestions = [
      "What's the current status of my case?",
      "What are the next steps?",
      "When should I expect an update?",
      "What do I need to do?",
    ];

    const statusQuestions: Record<string, string[]> = {
      discovery: [
        "What is discovery and how long does it take?",
        "Do I need to prepare for a deposition?",
      ],
      motion_pending: [
        "What motion was filed and what does it mean?",
        "When will we hear about the motion?",
      ],
      trial: [
        "When is the trial date?",
        "How should I prepare for trial?",
      ],
      settlement: [
        "Is there a settlement offer?",
        "What should I consider about the settlement?",
      ],
    };

    return [
      ...baseQuestions,
      ...(statusQuestions[matter.status] || []),
    ];
  },
});
