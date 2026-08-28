import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// Create a new matter template
export const create = mutation({
  args: {
    name: v.string(),
    practiceArea: v.string(),
    description: v.optional(v.string()),
    icon: v.optional(v.string()),
    color: v.optional(v.string()),
    taskTemplates: v.array(v.object({
      title: v.string(),
      description: v.optional(v.string()),
      priority: v.string(),
      daysFromStart: v.number(),
      assignedToRole: v.optional(v.string()),
    })),
    folderStructure: v.array(v.string()),
    milestones: v.array(v.object({
      title: v.string(),
      daysFromStart: v.number(),
    })),
    customFields: v.array(v.object({
      name: v.string(),
      type: v.string(),
      required: v.boolean(),
      options: v.optional(v.array(v.string())),
    })),
    isPublic: v.boolean(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const templateId = await ctx.db.insert("matterTemplates", {
      ...args,
      createdBy: identity.subject,
      createdAt: Date.now(),
      usageCount: 0,
    });

    return templateId;
  },
});

// Get all matter templates
export const list = query({
  args: {
    practiceArea: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    let templates = await ctx.db.query("matterTemplates").collect();

    // Filter by practice area if specified
    if (args.practiceArea) {
      templates = templates.filter(t => t.practiceArea === args.practiceArea);
    }

    // Filter to show only public templates or user's own templates
    templates = templates.filter(
      t => t.isPublic || t.createdBy === identity.subject
    );

    return templates;
  },
});

// Get a specific template by ID
export const getById = query({
  args: { id: v.id("matterTemplates") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

// Update a matter template
export const update = mutation({
  args: {
    id: v.id("matterTemplates"),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    taskTemplates: v.optional(v.array(v.object({
      title: v.string(),
      description: v.optional(v.string()),
      priority: v.string(),
      daysFromStart: v.number(),
      assignedToRole: v.optional(v.string()),
    }))),
    folderStructure: v.optional(v.array(v.string())),
    milestones: v.optional(v.array(v.object({
      title: v.string(),
      daysFromStart: v.number(),
    }))),
    customFields: v.optional(v.array(v.object({
      name: v.string(),
      type: v.string(),
      required: v.boolean(),
      options: v.optional(v.array(v.string())),
    }))),
    isPublic: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const { id, ...updates } = args;
    const template = await ctx.db.get(id);
    
    if (!template) throw new Error("Template not found");
    if (template.createdBy !== identity.subject) {
      throw new Error("Not authorized to update this template");
    }

    await ctx.db.patch(id, updates);
  },
});

// Delete a matter template
export const remove = mutation({
  args: { id: v.id("matterTemplates") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const template = await ctx.db.get(args.id);
    if (!template) throw new Error("Template not found");
    if (template.createdBy !== identity.subject) {
      throw new Error("Not authorized to delete this template");
    }

    await ctx.db.delete(args.id);
  },
});

// Increment usage count when template is used
export const incrementUsage = mutation({
  args: { id: v.id("matterTemplates") },
  handler: async (ctx, args) => {
    const template = await ctx.db.get(args.id);
    if (!template) throw new Error("Template not found");

    await ctx.db.patch(args.id, {
      usageCount: template.usageCount + 1,
    });
  },
});
