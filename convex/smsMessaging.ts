import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getAuthUserId, requireStaff, VALIDATION, validateString } from "./auth";
import { getOwnedRecord, requireOwnedRecord } from "./lib/ownership";

const PHONE_REGEX = /^\+?[1-9]\d{7,14}$/;

function validatePhoneNumber(phoneNumber: string): void {
  validateString(phoneNumber, "Phone number", VALIDATION.MAX_PHONE_LENGTH);
  const normalized = phoneNumber.replace(/[\s()-]/g, "");
  if (!PHONE_REGEX.test(normalized)) {
    throw new Error("Invalid phone number format");
  }
}

export const listConversations = query({
  args: { status: v.optional(v.string()) },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const status = (args.status === "archived" ? "archived" : "active") as "active" | "archived";
    return await ctx.db
      .query("smsConversations")
      .withIndex("by_status", (q) => q.eq("status", status))
      .filter((q) => q.eq(q.field("userId"), userId))
      .order("desc")
      .take(50)
      .then((results) =>
        results.sort((a, b) => b.lastMessageAt - a.lastMessageAt)
      );
  },
});

export const getConversation = query({
  args: { id: v.id("smsConversations") },
  handler: async (ctx, args) => {
    const conversation = await ctx.db.get(args.id);
    return await getOwnedRecord(ctx, conversation);
  },
});

export const getMessages = query({
  args: {
    conversationId: v.id("smsConversations"),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const conversation = await ctx.db.get(args.conversationId);
    const ownedConversation = await getOwnedRecord(ctx, conversation);
    if (!ownedConversation) return [];

    return await ctx.db
      .query("smsMessages")
      .withIndex("by_conversation", (q) =>
        q.eq("conversationId", args.conversationId)
      )
      .order("desc")
      .take(args.limit || 100)
      .then((msgs) => msgs.reverse());
  },
});

export const sendMessage = mutation({
  args: {
    conversationId: v.optional(v.id("smsConversations")),
    clientId: v.id("clients"),
    matterId: v.optional(v.id("matters")),
    phoneNumber: v.string(),
    clientName: v.string(),
    content: v.string(),
    fromNumber: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthorized");

    validatePhoneNumber(args.phoneNumber);
    validateString(args.content, "Message content", VALIDATION.MAX_STR_LENGTH);
    validateString(args.clientName, "Client name", VALIDATION.MAX_NAME_LENGTH);

    const client = await ctx.db.get(args.clientId);
    await requireOwnedRecord(ctx, client, "Client");

    if (args.matterId) {
      const matter = await ctx.db.get(args.matterId);
      await requireOwnedRecord(ctx, matter, "Matter");
    }

    const now = Date.now();
    let conversationId = args.conversationId;

    if (conversationId) {
      const conversation = await ctx.db.get(conversationId);
      await requireOwnedRecord(ctx, conversation, "Conversation");
      await ctx.db.patch(conversationId, {
        lastMessageAt: now,
        lastMessagePreview: args.content,
        lastMessageDirection: "sent",
      });
    } else {
      conversationId = await ctx.db.insert("smsConversations", {
        userId,
        clientId: args.clientId,
        matterId: args.matterId,
        phoneNumber: args.phoneNumber,
        clientName: args.clientName,
        lastMessageAt: now,
        lastMessagePreview: args.content,
        lastMessageDirection: "sent",
        unreadCount: 0,
        status: "active",
        isMuted: false,
        createdAt: now,
      });
    }

    return await ctx.db.insert("smsMessages", {
      conversationId,
      userId,
      direction: "sent",
      content: args.content,
      fromNumber: args.fromNumber || "+254700000000",
      toNumber: args.phoneNumber,
      status: "queued",
      sentAt: now,
      segments: Math.ceil(args.content.length / 160),
    });
  },
});

export const markAsRead = mutation({
  args: { conversationId: v.id("smsConversations") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const conversation = await ctx.db.get(args.conversationId);
    await requireOwnedRecord(ctx, conversation, "Conversation");

    await ctx.db.patch(args.conversationId, { unreadCount: 0 });

    const messages = await ctx.db
      .query("smsMessages")
      .withIndex("by_conversation", (q) =>
        q.eq("conversationId", args.conversationId)
      )
      .collect();

    for (const msg of messages) {
      if (msg.direction === "received" && msg.status !== "read") {
        await ctx.db.patch(msg._id, { status: "read", readAt: Date.now() });
      }
    }
  },
});

export const archiveConversation = mutation({
  args: { id: v.id("smsConversations") },
  handler: async (ctx, args) => {
    const conversation = await ctx.db.get(args.id);
    await requireOwnedRecord(ctx, conversation, "Conversation");
    await ctx.db.patch(args.id, { status: "archived" });
  },
});

export const unarchiveConversation = mutation({
  args: { id: v.id("smsConversations") },
  handler: async (ctx, args) => {
    const conversation = await ctx.db.get(args.id);
    await requireOwnedRecord(ctx, conversation, "Conversation");
    await ctx.db.patch(args.id, { status: "active" });
  },
});

export const getUnreadCount = query({
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return 0;

    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) return 0;

    const conversations = await ctx.db
      .query("smsConversations")
      .withIndex("by_status", (q) => q.eq("status", "active"))
      .filter((q) => q.eq(q.field("userId"), userId))
      .collect();

    return conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0);
  },
});

export const listTemplates = query({
  args: { category: v.optional(v.string()) },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    if (args.category) {
      return await ctx.db
        .query("smsTemplates")
        .withIndex("by_category", (q) => q.eq("category", args.category!))
        .filter((q) => q.eq(q.field("userId"), userId))
        .collect();
    }

    return await ctx.db
      .query("smsTemplates")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
  },
});

export const createTemplate = mutation({
  args: {
    name: v.string(),
    content: v.string(),
    category: v.optional(v.string()),
    variables: v.array(v.object({
      name: v.string(),
      label: v.string(),
      defaultValue: v.optional(v.string()),
    })),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthorized");

    validateString(args.name, "Template name", VALIDATION.MAX_NAME_LENGTH);
    validateString(args.content, "Template content", VALIDATION.MAX_DESC_LENGTH);

    return await ctx.db.insert("smsTemplates", {
      userId,
      name: args.name,
      content: args.content,
      category: args.category,
      variables: args.variables,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      usageCount: 0,
    });
  },
});

export const deleteTemplate = mutation({
  args: { id: v.id("smsTemplates") },
  handler: async (ctx, args) => {
    const template = await ctx.db.get(args.id);
    await requireOwnedRecord(ctx, template, "Template");
    await ctx.db.delete(args.id);
  },
});
