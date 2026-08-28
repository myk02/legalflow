import { v } from "convex/values";
import { mutation, query, QueryCtx, MutationCtx } from "./_generated/server";
import { Doc, Id } from "./_generated/dataModel";
import { getAuthInfo, requireStaff } from "./auth";

type ThreadDoc = Doc<"messageThreads">;

async function assertThreadAccess(
  ctx: QueryCtx | MutationCtx,
  thread: ThreadDoc
): Promise<void> {
  const auth = await getAuthInfo(ctx);
  if (!auth) throw new Error("Not authenticated");

  if (auth.role === "client") {
    if (!auth.client || thread.clientId !== auth.client._id) {
      throw new Error("Unauthorized");
    }
    return;
  }

  const staffRow = await ctx.db
    .query("users")
    .withIndex("by_clerk_id", (q) => q.eq("clerkId", auth.identity.subject))
    .first();
  if (!staffRow) throw new Error("Unauthorized");

  const client = await ctx.db.get(thread.clientId);
  if (!client) throw new Error("Thread not found");

  const teamMember = await ctx.db
    .query("teamMembers")
    .withIndex("by_email", (q) => q.eq("email", auth.identity.email ?? ""))
    .first();
  const isTeamMember = teamMember !== null && teamMember.status === "active";

  if (client.userId !== auth.identity.subject && !isTeamMember) {
    throw new Error("Unauthorized");
  }
}

async function assertStaffOwnsClient(
  ctx: QueryCtx | MutationCtx,
  clientId: Id<"clients">
): Promise<void> {
  const auth = await requireStaff(ctx);
  const client = await ctx.db.get(clientId);
  if (!client) throw new Error("Client not found");

  const teamMember = await ctx.db
    .query("teamMembers")
    .withIndex("by_email", (q) => q.eq("email", auth.identity.email ?? ""))
    .first();
  const isTeamMember = teamMember !== null && teamMember.status === "active";

  if (client.userId !== auth.identity.subject && !isTeamMember) {
    throw new Error("Unauthorized");
  }
}

// Create a new message thread
export const createThread = mutation({
  args: {
    clientId: v.id("clients"),
    matterId: v.optional(v.id("matters")),
    subject: v.string(),
    initialMessage: v.string(),
  },
  handler: async (ctx, args) => {
    await assertStaffOwnsClient(ctx, args.clientId);

    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const senderId = identity.subject;
    const senderName = identity.name || identity.email || "Unknown";

    // Create the thread
    const threadId = await ctx.db.insert("messageThreads", {
      clientId: args.clientId,
      matterId: args.matterId,
      subject: args.subject,
      participants: [senderId, args.clientId],
      lastMessageAt: Date.now(),
      lastMessagePreview: args.initialMessage.substring(0, 100),
      lastMessageSender: senderName,
      unreadCount: { [args.clientId]: 1 },
      isArchived: false,
      priority: "normal",
      status: "active",
      createdAt: Date.now(),
    });

    // Create the first message
    await ctx.db.insert("messages", {
      threadId,
      senderId,
      senderType: "attorney",
      senderName,
      content: args.initialMessage,
      sentAt: Date.now(),
      readBy: [senderId],
    });

    return threadId;
  },
});

// Send a message in an existing thread
export const sendMessage = mutation({
  args: {
    threadId: v.id("messageThreads"),
    content: v.string(),
    attachments: v.optional(v.array(v.object({
      name: v.string(),
      url: v.string(),
      size: v.number(),
      type: v.string(),
    }))),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    // Get the thread
    const thread = await ctx.db.get(args.threadId);
    if (!thread) throw new Error("Thread not found");
    await assertThreadAccess(ctx, thread);

    const senderId = identity.subject;
    const senderName = identity.name || identity.email || "Unknown";

    // Determine sender type
    let senderType: "attorney" | "staff" | "client" = "attorney";
    const callerClient = await ctx.db
      .query("clients")
      .withIndex("by_email", (q) => q.eq("email", identity.email ?? ""))
      .first();
    if (callerClient && callerClient._id === thread.clientId) {
      senderType = "client";
    }

    // Create the message
    const messageId = await ctx.db.insert("messages", {
      threadId: args.threadId,
      senderId,
      senderType,
      senderName,
      content: args.content,
      attachments: args.attachments,
      sentAt: Date.now(),
      readBy: [senderId],
    });

    // Update thread with latest message info
    const unreadCount: Record<string, number> = thread.unreadCount || {};
    for (const participantId of thread.participants) {
      if (participantId !== senderId) {
        unreadCount[participantId] = (unreadCount[participantId] || 0) + 1;
      }
    }

    await ctx.db.patch(args.threadId, {
      lastMessageAt: Date.now(),
      lastMessagePreview: args.content.substring(0, 100),
      lastMessageSender: senderName,
      unreadCount,
    });

    return messageId;
  },
});

// Get all threads for a client — callable by the owning firm user AND by
// the portal client themselves (the old requireStaff guard broke the
// client's Messages tab entirely).
export const getClientThreads = query({
  args: { clientId: v.id("clients") },
  handler: async (ctx, args) => {
    const auth = await getAuthInfo(ctx);
    if (!auth) throw new Error("Not authenticated");

    if (auth.role === "client") {
      if (!auth.client || auth.client._id !== args.clientId) {
        throw new Error("Unauthorized");
      }
    } else {
      await assertStaffOwnsClient(ctx, args.clientId);
    }

    const threads = await ctx.db
      .query("messageThreads")
      .withIndex("by_client", (q) => q.eq("clientId", args.clientId))
      .order("desc")
      .collect();

    return threads;
  },
});

// Get all messages in a thread
export const getThreadMessages = query({
  args: { threadId: v.id("messageThreads") },
  handler: async (ctx, args) => {
    const thread = await ctx.db.get(args.threadId);
    if (!thread) throw new Error("Thread not found");
    await assertThreadAccess(ctx, thread);

    const messages = await ctx.db
      .query("messages")
      .withIndex("by_thread", (q) => q.eq("threadId", args.threadId))
      .order("asc")
      .collect();

    return messages;
  },
});

// Mark messages as read
export const markAsRead = mutation({
  args: { threadId: v.id("messageThreads") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const userId = identity.subject;

    const thread = await ctx.db.get(args.threadId);
    if (!thread) throw new Error("Thread not found");
    await assertThreadAccess(ctx, thread);

    // Get all unread messages in the thread
    const messages = await ctx.db
      .query("messages")
      .withIndex("by_thread", (q) => q.eq("threadId", args.threadId))
      .collect();

    // Update each message that hasn't been read by this user
    for (const message of messages) {
      const readBy = message.readBy || [];
      if (!readBy.includes(userId)) {
        await ctx.db.patch(message._id, {
          readBy: [...readBy, userId],
          readAt: Date.now(),
        });
      }
    }

    // Update thread unread count
    const unreadCount: Record<string, number> = thread.unreadCount || {};
    unreadCount[userId] = 0;
    await ctx.db.patch(args.threadId, { unreadCount });
  },
});

// Get threads for attorney (all threads they're participating in)
export const getAttorneyThreads = query({
  args: {},
  handler: async (ctx) => {
    const auth = await requireStaff(ctx);
    const identity = auth.identity;

    const threads = await ctx.db
      .query("messageThreads")
      .order("desc")
      .take(100);

    return threads.filter((t) => t.participants.includes(identity.subject));
  },
});

// Archive a thread
export const archiveThread = mutation({
  args: { threadId: v.id("messageThreads"), isArchived: v.boolean() },
  handler: async (ctx, args) => {
    const thread = await ctx.db.get(args.threadId);
    if (!thread) throw new Error("Thread not found");
    await assertThreadAccess(ctx, thread);
    await requireStaff(ctx);
    await ctx.db.patch(args.threadId, {
      isArchived: args.isArchived,
    });
  },
});

// Update thread priority
export const updateThreadPriority = mutation({
  args: {
    threadId: v.id("messageThreads"),
    priority: v.union(
      v.literal("low"),
      v.literal("normal"),
      v.literal("high"),
      v.literal("urgent")
    ),
  },
  handler: async (ctx, args) => {
    const thread = await ctx.db.get(args.threadId);
    if (!thread) throw new Error("Thread not found");
    await assertThreadAccess(ctx, thread);
    await requireStaff(ctx);
    await ctx.db.patch(args.threadId, {
      priority: args.priority,
    });
  },
});

// Assign thread to attorney
export const assignThread = mutation({
  args: {
    threadId: v.id("messageThreads"),
    assignedTo: v.string(),
  },
  handler: async (ctx, args) => {
    const thread = await ctx.db.get(args.threadId);
    if (!thread) throw new Error("Thread not found");
    await assertThreadAccess(ctx, thread);
    await requireStaff(ctx);
    await ctx.db.patch(args.threadId, {
      assignedTo: args.assignedTo,
    });
  },
});
