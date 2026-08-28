import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireStaff, assertMatterOwnership } from "./auth";

async function assertTemplateOwner(
  ctx: any,
  templateId: any
): Promise<void> {
  const auth = await requireStaff(ctx);
  const template = await ctx.db.get(templateId);
  if (!template) throw new Error("Template not found");
  if (template.createdBy !== auth.identity.subject) {
    throw new Error("Not authorized");
  }
}

/**
 * Create a new task template
 */
export const create = mutation({
  args: {
    name: v.string(),
    description: v.optional(v.string()),
    category: v.string(),
    practiceArea: v.optional(v.string()),
    tasks: v.array(v.object({
      title: v.string(),
      description: v.optional(v.string()),
      priority: v.string(),
      daysFromTrigger: v.number(),
      duration: v.optional(v.number()),
      assignToRole: v.optional(v.string()),
      dependencies: v.optional(v.array(v.number())),
      checklist: v.optional(v.array(v.string())),
    })),
    isPublic: v.boolean(),
    createdBy: v.string(),
  },
  handler: async (ctx, args) => {
    const auth = await requireStaff(ctx);
    return await ctx.db.insert("taskTemplates", {
      ...args,
      createdBy: auth.identity.subject,
      createdAt: Date.now(),
      usageCount: 0,
    });
  },
});

/**
 * List all task templates
 */
export const list = query({
  args: {
    practiceArea: v.optional(v.string()),
    category: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const auth = await requireStaff(ctx);
    let templates;

    if (args.practiceArea) {
      templates = await ctx.db
        .query("taskTemplates")
        .withIndex("by_practice_area", (q) =>
          q.eq("practiceArea", args.practiceArea)
        )
        .collect();
    } else {
      templates = await ctx.db.query("taskTemplates").collect();
    }

    const visible = templates.filter(
      (t) => t.isPublic || t.createdBy === auth.identity.subject
    );

    // Filter by category if specified
    if (args.category) {
      return visible.filter((t) => t.category === args.category);
    }

    return visible;
  },
});

/**
 * Get a specific task template
 */
export const get = query({
  args: { id: v.id("taskTemplates") },
  handler: async (ctx, args) => {
    const auth = await requireStaff(ctx);
    const template = await ctx.db.get(args.id);
    if (!template) throw new Error("Template not found");
    if (!template.isPublic && template.createdBy !== auth.identity.subject) {
      throw new Error("Not authorized");
    }
    return template;
  },
});

/**
 * Update task template
 */
export const update = mutation({
  args: {
    id: v.id("taskTemplates"),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    tasks: v.optional(v.array(v.object({
      title: v.string(),
      description: v.optional(v.string()),
      priority: v.string(),
      daysFromTrigger: v.number(),
      duration: v.optional(v.number()),
      assignToRole: v.optional(v.string()),
      dependencies: v.optional(v.array(v.number())),
      checklist: v.optional(v.array(v.string())),
    }))),
    isPublic: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    await assertTemplateOwner(ctx, args.id);
    const { id, ...updates } = args;
    await ctx.db.patch(id, updates);
  },
});

/**
 * Delete task template
 */
export const remove = mutation({
  args: { id: v.id("taskTemplates") },
  handler: async (ctx, args) => {
    await assertTemplateOwner(ctx, args.id);
    await ctx.db.delete(args.id);
  },
});

/**
 * Increment usage count
 */
export const incrementUsage = mutation({
  args: { id: v.id("taskTemplates") },
  handler: async (ctx, args) => {
    await assertTemplateOwner(ctx, args.id);
    const template = await ctx.db.get(args.id);
    if (template) {
      await ctx.db.patch(args.id, {
        usageCount: template.usageCount + 1,
      });
    }
  },
});

/**
 * Create tasks from template for a matter
 */
export const applyToMatter = mutation({
  args: {
    templateId: v.id("taskTemplates"),
    matterId: v.id("matters"),
    startDate: v.number(),
    assignedTo: v.string(),
    createdBy: v.string(),
  },
  handler: async (ctx, args) => {
    const auth = await requireStaff(ctx);
    await assertMatterOwnership(ctx, args.matterId);

    const template = await ctx.db.get(args.templateId);
    if (!template) {
      throw new Error("Template not found");
    }

    const createdTasks = [];

    // Get the matter to retrieve userId
    const matter = await ctx.db.get(args.matterId);
    const userId = matter?.userId || "system";

    // Create tasks from template
    for (const taskTemplate of template.tasks) {
      // Calculate due date based on start date and daysFromTrigger
      const dueDate = args.startDate + (taskTemplate.daysFromTrigger * 24 * 60 * 60 * 1000);

      const taskId = await ctx.db.insert("tasks", {
        userId,
        matterId: args.matterId,
        assignedTo: args.assignedTo,
        title: taskTemplate.title,
        description: taskTemplate.description,
        dueDate: dueDate,
        priority: taskTemplate.priority,
        status: "pending",
        createdBy: auth.identity.subject,
        createdDate: Date.now(),
        templateId: args.templateId,
      });

      createdTasks.push(taskId);
    }

    // Increment usage count
    await ctx.db.patch(args.templateId, {
      usageCount: template.usageCount + 1,
    });

    return createdTasks;
  },
});
