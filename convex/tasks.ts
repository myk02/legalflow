import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireStaff, requireActiveStaff, getAuthUserId, validateString, validateOptionalString } from "./auth";
import { canAccessUser, assertFirmWriter, getFirmUserIds } from "./lib/firmScope";

async function collectFirmTasks(ctx: any, userId: string) {
  const ids = await getFirmUserIds(ctx, userId);
  const all = [];
  for (const uid of ids) {
    all.push(
      ...(await ctx.db
        .query("tasks")
        .withIndex("by_user", (q: any) => q.eq("userId", uid))
        .collect())
    );
  }
  return all;
}

export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    return await collectFirmTasks(ctx, userId!);
  },
});

export const listByMatter = query({
  args: { matterId: v.id("matters") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const matter = await ctx.db.get(args.matterId);
    if (!matter || !(await canAccessUser(ctx, userId, matter.userId))) {
      return [];
    }
    return await ctx.db
      .query("tasks")
      .withIndex("by_user", (q) => q.eq("userId", matter.userId!))
      .filter((q) => q.eq(q.field("matterId"), args.matterId))
      .collect();
  },
});

export const create = mutation({
  args: {
    matterId: v.optional(v.id("matters")),
    assignedTo: v.string(),
    title: v.string(),
    description: v.optional(v.string()),
    dueDate: v.number(),
    priority: v.string(),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    validateString(args.title, "title");
    validateString(args.assignedTo, "assignedTo", 200);
    validateString(args.priority, "priority", 50);
    validateOptionalString(args.description, "description", 5000);
    const userId = await getAuthUserId(ctx);
    await assertFirmWriter(ctx, userId!);

    // Attribute the task to the matter's owner so it lands in the firm's
    // shared workspace even when a colleague creates it.
    let ownerId = userId!;
    if (args.matterId) {
      const matter = await ctx.db.get(args.matterId);
      if (matter) ownerId = matter.userId ?? ownerId;
    }

    const taskId = await ctx.db.insert("tasks", {
      ...args,
      userId: ownerId,
      status: "pending",
      createdBy: userId!,
      createdDate: Date.now(),
      completedDate: undefined,
    });
    return taskId;
  },
});

export const update = mutation({
  args: {
    id: v.id("tasks"),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    dueDate: v.optional(v.number()),
    priority: v.optional(v.string()),
    status: v.optional(v.string()),
    completedDate: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    await assertFirmWriter(ctx, userId!);
    const { id, ...updates } = args;
    const task = await ctx.db.get(id);
    if (!task || !(await canAccessUser(ctx, userId, task.userId))) {
      throw new Error("Not authorized to update this task");
    }
    if (updates.status !== undefined) {
      updates.completedDate =
        updates.status === "completed"
          ? (updates.completedDate ?? Date.now())
          : undefined;
    }
    await ctx.db.patch(id, updates);
    return id;
  },
});

export const complete = mutation({
  args: { id: v.id("tasks") },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    await assertFirmWriter(ctx, userId!);
    const task = await ctx.db.get(args.id);
    if (!task || !(await canAccessUser(ctx, userId, task.userId))) {
      throw new Error("Not authorized to update this task");
    }
    await ctx.db.patch(args.id, {
      status: "completed",
      completedDate: Date.now(),
    });
    return args.id;
  },
});

export const remove = mutation({
  args: { id: v.id("tasks") },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    await assertFirmWriter(ctx, userId!);
    const task = await ctx.db.get(args.id);
    if (!task || !(await canAccessUser(ctx, userId, task.userId))) {
      throw new Error("Not authorized to delete this task");
    }
    await ctx.db.delete(args.id);
    return args.id;
  },
});

export const getDueToday = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const tasks = await collectFirmTasks(ctx, userId!);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    return tasks.filter(
      (task) => 
        task.status !== "completed" &&
        task.dueDate >= today.getTime() &&
        task.dueDate < tomorrow.getTime()
    );
  },
});

export const getOverdue = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const tasks = await collectFirmTasks(ctx, userId!);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    return tasks.filter(
      (task) =>
        task.status !== "completed" &&
        task.dueDate < today.getTime()
    );
  },
});

// New function for widget system
export const getPendingTasks = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const tasks = (await collectFirmTasks(ctx, userId!))
      .filter((t) => t.status !== "completed")
      .sort((a, b) => b._creationTime - a._creationTime)
      .slice(0, args.limit || 10);

    return tasks;
  },
});

export const updateTaskStatus = mutation({
  args: {
    id: v.id("tasks"),
    status: v.string(),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    await assertFirmWriter(ctx, userId!);
    const task = await ctx.db.get(args.id);
    if (!task || !(await canAccessUser(ctx, userId, task.userId))) {
      throw new Error("Not authorized to update this task");
    }
    await ctx.db.patch(args.id, {
      status: args.status,
      completedDate: args.status === "completed" ? Date.now() : undefined,
    });
    return args.id;
  },
});
