import { v } from "convex/values";
import { mutation, query, QueryCtx, MutationCtx } from "./_generated/server";
import { Doc, Id } from "./_generated/dataModel";
import { requireStaff } from "./auth";
import { autoGenerateVariables, detectMissingVariables } from "./templateEngine";
import { TEMPLATE_CATALOG } from "./templateCatalog";

async function requireOwnedTemplate(
  ctx: QueryCtx | MutationCtx,
  id: Id<"documentTemplates">
) {
  const auth = await requireStaff(ctx);
  const template: Doc<"documentTemplates"> | null = await ctx.db.get(id);
  if (!template || template.userId !== auth.identity.subject) {
    throw new Error("Template not found");
  }
  return { auth, template };
}

// List all templates
export const list = query({
  args: {},
  handler: async (ctx) => {
    const auth = await requireStaff(ctx);
    return await ctx.db
      .query("documentTemplates")
      .filter((q) => q.eq(q.field("userId"), auth.identity.subject))
      .order("desc")
      .collect();
  },
});

// Get template by ID
export const getById = query({
  args: { id: v.id("documentTemplates") },
  handler: async (ctx, args) => {
    const { template } = await requireOwnedTemplate(ctx, args.id);
    return template;
  },
});

// Get templates by category
export const getByCategory = query({
  args: { category: v.string() },
  handler: async (ctx, args) => {
    const auth = await requireStaff(ctx);
    return await ctx.db
      .query("documentTemplates")
      .filter((q) =>
        q.and(
          q.eq(q.field("category"), args.category),
          q.eq(q.field("userId"), auth.identity.subject)
        )
      )
      .collect();
  },
});

// Get templates by practice area
export const getByPracticeArea = query({
  args: { practiceArea: v.string() },
  handler: async (ctx, args) => {
    const auth = await requireStaff(ctx);
    return await ctx.db
      .query("documentTemplates")
      .filter((q) =>
        q.and(
          q.eq(q.field("practiceArea"), args.practiceArea),
          q.eq(q.field("userId"), auth.identity.subject)
        )
      )
      .collect();
  },
});

// Create new template
export const create = mutation({
  args: {
    name: v.string(),
    description: v.optional(v.string()),
    category: v.string(),
    practiceArea: v.string(),
    templateContent: v.string(),
    variables: v.array(
      v.object({
        name: v.string(),
        label: v.string(),
        type: v.string(),
        required: v.boolean(),
        placeholder: v.optional(v.string()),
        helpText: v.optional(v.string()),
        defaultValue: v.optional(v.string()),
        options: v.optional(v.array(v.string())),
      })
    ),
    conditionalLogic: v.optional(
      v.array(
        v.object({
          condition: v.string(),
          action: v.string(),
          target: v.string(),
        })
      )
    ),
    createdBy: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const userId = identity.subject;

    // Auto-detect variables from content
    const mergedVariables = autoGenerateVariables(args.templateContent, args.variables);

    // Warn about detected but undefined variables
    const missing = detectMissingVariables(args.templateContent, mergedVariables);
    if (missing.length > 0) {
      console.warn(`Template "${args.name}": auto-generated variables for: ${missing.join(", ")}`);
    }

    const templateId = await ctx.db.insert("documentTemplates", {
      userId,
      name: args.name,
      description: args.description,
      category: args.category,
      practiceArea: args.practiceArea,
      templateContent: args.templateContent,
      variables: mergedVariables,
      conditionalLogic: args.conditionalLogic,
      createdBy: args.createdBy,
      createdDate: Date.now(),
      currentVersion: 1,
      isActive: true,
      usageCount: 0,
      reviewStatus: "pending",
    });

    // Create initial version snapshot
    await ctx.db.insert("templateVersions", {
      templateId,
      versionNumber: 1,
      templateContent: args.templateContent,
      variables: mergedVariables,
      conditionalLogic: args.conditionalLogic,
      changeDescription: "Initial version",
      createdBy: args.createdBy,
      createdAt: Date.now(),
    });

    return templateId;
  },
});

// Update template
export const update = mutation({
  args: {
    id: v.id("documentTemplates"),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    category: v.optional(v.string()),
    practiceArea: v.optional(v.string()),
    templateContent: v.optional(v.string()),
    isActive: v.optional(v.boolean()),
    variables: v.optional(
      v.array(
        v.object({
          name: v.string(),
          label: v.string(),
          type: v.string(),
          required: v.boolean(),
          placeholder: v.optional(v.string()),
          helpText: v.optional(v.string()),
          defaultValue: v.optional(v.string()),
          options: v.optional(v.array(v.string())),
        })
      )
    ),
    conditionalLogic: v.optional(
      v.array(
        v.object({
          condition: v.string(),
          action: v.string(),
          target: v.string(),
        })
      )
    ),
    changeDescription: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const auth = await requireStaff(ctx);
    const { id, changeDescription, ...updates } = args;

    const existing = await ctx.db.get(id);
    if (!existing) throw new Error("Template not found");
    if (existing.userId !== auth.identity.subject) throw new Error("Template not found");

    // Auto-detect variables if content changed
    let resolvedVariables = updates.variables ?? existing.variables;
    if (updates.templateContent !== undefined) {
      resolvedVariables = autoGenerateVariables(updates.templateContent, resolvedVariables);
    }

    // Increment version and create snapshot
    const nextVersion = (existing.currentVersion ?? 0) + 1;

    await ctx.db.patch(id, {
      ...updates,
      variables: resolvedVariables,
      currentVersion: nextVersion,
    });

    // Save version snapshot
    await ctx.db.insert("templateVersions", {
      templateId: id,
      versionNumber: nextVersion,
      templateContent: updates.templateContent ?? existing.templateContent,
      variables: resolvedVariables,
      conditionalLogic: updates.conditionalLogic ?? existing.conditionalLogic,
      changeDescription: changeDescription ?? `Version ${nextVersion}`,
      createdBy: auth.identity.email ?? auth.identity.name ?? "Unknown",
      createdAt: Date.now(),
    });
  },
});

// Increment usage count
export const incrementUsage = mutation({
  args: { id: v.id("documentTemplates") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const template = await ctx.db.get(args.id);
    if (template) {
      await ctx.db.patch(args.id, {
        usageCount: template.usageCount + 1,
      });
    }
  },
});

// Search templates by text across name, description, content, tags
export const search = query({
  args: { query: v.string(), limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const auth = await requireStaff(ctx);
    const limit = args.limit || 50;
    const q = args.query.toLowerCase();
    const templates = await ctx.db
      .query("documentTemplates")
      .filter((f) => f.eq(f.field("userId"), auth.identity.subject))
      .collect();
    return templates
      .filter((t) => {
        if (t.name?.toLowerCase().includes(q)) return true;
        if (t.description?.toLowerCase().includes(q)) return true;
        if (t.tags?.some((tag) => tag.toLowerCase().includes(q))) return true;
        if (t.category?.toLowerCase().includes(q)) return true;
        if (t.practiceArea?.toLowerCase().includes(q)) return true;
        if (t.templateContent?.toLowerCase().includes(q)) return true;
        if (t.keyProvisions?.some((p) => p.toLowerCase().includes(q))) return true;
        return false;
      })
      .slice(0, limit);
  },
});

// Get templates by review status
export const getByReviewStatus = query({
  args: { status: v.string() },
  handler: async (ctx, args) => {
    const auth = await requireStaff(ctx);
    return await ctx.db
      .query("documentTemplates")
      .filter((q) =>
        q.and(
          q.eq(q.field("reviewStatus"), args.status),
          q.eq(q.field("userId"), auth.identity.subject)
        )
      )
      .collect();
  },
});

// Update review status
export const updateReviewStatus = mutation({
  args: {
    id: v.id("documentTemplates"),
    reviewStatus: v.string(),
    reviewNotes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { auth } = await requireOwnedTemplate(ctx, args.id);
    const updates: any = {
      reviewStatus: args.reviewStatus,
      reviewedBy: auth.identity.email || auth.identity.name || "Unknown",
      reviewedAt: Date.now(),
    };
    if (args.reviewNotes !== undefined) updates.reviewNotes = args.reviewNotes;
    if (args.reviewStatus === "approved") updates.attorneyReviewed = true;
    await ctx.db.patch(args.id, updates);
  },
});

// Get template stats (category counts, total, reviewed)
export const getStats = query({
  handler: async (ctx) => {
    const auth = await requireStaff(ctx);
    const templates = await ctx.db
      .query("documentTemplates")
      .filter((q) => q.eq(q.field("userId"), auth.identity.subject))
      .collect();
    const categories: Record<string, number> = {};
    let reviewed = 0;
    let pendingReview = 0;
    for (const t of templates) {
      const cat = t.category || "Uncategorized";
      categories[cat] = (categories[cat] || 0) + 1;
      if (t.reviewStatus === "approved") reviewed++;
      if (!t.reviewStatus || t.reviewStatus === "pending") pendingReview++;
    }
    return {
      total: templates.length,
      reviewed,
      pendingReview,
      categories,
    };
  },
});

// Delete template
export const remove = mutation({
  args: { id: v.id("documentTemplates") },
  handler: async (ctx, args) => {
    await requireOwnedTemplate(ctx, args.id);
    await ctx.db.delete(args.id);
  },
});

// Get all versions of a template
export const getVersions = query({
  args: { templateId: v.id("documentTemplates") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    return await ctx.db
      .query("templateVersions")
      .withIndex("by_template", (q) => q.eq("templateId", args.templateId))
      .order("desc")
      .collect();
  },
});

// Get a specific version
export const getVersion = query({
  args: { versionId: v.id("templateVersions") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    return await ctx.db.get(args.versionId);
  },
});

// Rollback to a specific version
export const rollbackToVersion = mutation({
  args: {
    templateId: v.id("documentTemplates"),
    versionId: v.id("templateVersions"),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const version = await ctx.db.get(args.versionId);
    if (!version || version.templateId !== args.templateId) {
      throw new Error("Version not found for this template");
    }

    const template = await ctx.db.get(args.templateId);
    if (!template) throw new Error("Template not found");

    const nextVersion = (template.currentVersion ?? 0) + 1;

    await ctx.db.patch(args.templateId, {
      templateContent: version.templateContent,
      variables: version.variables,
      conditionalLogic: version.conditionalLogic,
      currentVersion: nextVersion,
    });

    // Create new version pointing to the restored content
    await ctx.db.insert("templateVersions", {
      templateId: args.templateId,
      versionNumber: nextVersion,
      templateContent: version.templateContent,
      variables: version.variables,
      conditionalLogic: version.conditionalLogic,
      changeDescription: `Rolled back to version ${version.versionNumber}`,
      createdBy: identity?.email ?? identity?.name ?? "Unknown",
      createdAt: Date.now(),
    });
  },
});

// Get most used templates
export const getMostUsed = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const limit = args.limit || 10;
    const templates = await ctx.db.query("documentTemplates").collect();
    return templates
      .sort((a, b) => b.usageCount - a.usageCount)
      .slice(0, limit);
  },
});

// Ensure this user's template library contains every catalog entry
// (upsert by name - never duplicates, and existing accounts gain new templates).
export const seedBasicTemplates = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const createdBy = identity.email || identity.name || "System";
    const userId = identity.subject;

    const existing = await ctx.db
      .query("documentTemplates")
      .filter((q) => q.eq(q.field("userId"), userId))
      .collect();
    const existingNames = new Set(existing.map((t) => t.name));

    let count = 0;
    for (const tpl of TEMPLATE_CATALOG) {
      if (existingNames.has(tpl.name)) continue;
      await ctx.db.insert("documentTemplates", {
        userId,
        name: tpl.name,
        description: tpl.description,
        category: tpl.category,
        practiceArea: tpl.practiceArea,
        templateContent: tpl.templateContent,
        variables: tpl.variables,
        icon: tpl.icon,
        color: tpl.color,
        tags: tpl.tags,
        difficulty: tpl.difficulty,
        estimatedMinutes: tpl.estimatedMinutes,
        popularity: tpl.popularity,
        createdBy,
        createdDate: Date.now(),
        currentVersion: 1,
        isActive: true,
        usageCount: 0,
      });
      count++;
    }

    return { success: true, message: `Added ${count} templates`, count };
  },
});

