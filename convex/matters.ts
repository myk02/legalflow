import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireStaff, requireActiveStaff, getAuthUserId, validateString, validateOptionalString } from "./auth";
import { canAccessUser, assertFirmWriter, getFirmUserIds } from "./lib/firmScope";
import { auditServerEvent } from "./lib/serverAudit";

/** Fetch matters across every user in the caller's firm. */
async function collectFirmMatters(ctx: any, userId: string) {
  const ids = await getFirmUserIds(ctx, userId);
  const all = [];
  for (const uid of ids) {
    all.push(
      ...(await ctx.db
        .query("matters")
        .withIndex("by_user", (q: any) => q.eq("userId", uid))
        .collect())
    );
  }
  return all;
}

export const getAll = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    return await collectFirmMatters(ctx, userId!);
  },
});

export const getById = query({
  args: { id: v.id("matters") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const matter = await ctx.db.get(args.id);
    if (!matter || !(await canAccessUser(ctx, userId, matter.userId))) {
      return null;
    }
    return matter;
  },
});

export const create = mutation({
  args: {
    clientId: v.id("clients"),
    title: v.string(),
    type: v.string(),
    status: v.string(),
    practiceArea: v.string(),
    assignedAttorneyId: v.optional(v.string()),
    billingRate: v.optional(v.number()),
    description: v.optional(v.string()),
    caseNumber: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    await assertFirmWriter(ctx, userId!);
    validateString(args.title, "title");
    validateString(args.type, "type", 100);
    validateString(args.status, "status", 50);
    validateString(args.practiceArea, "practiceArea", 100);
    validateOptionalString(args.assignedAttorneyId, "assignedAttorneyId", 100);
    validateOptionalString(args.description, "description", 5000);
    validateOptionalString(args.caseNumber, "caseNumber", 100);
    const matterId = await ctx.db.insert("matters", {
      ...args,
      userId: userId!,
      openDate: Date.now(),
      closeDate: undefined,
      customFields: {},
    });
    await auditServerEvent(ctx, { userId, activityType: "data_create", entityType: "matter", entityId: matterId, entityName: args.title });
    return matterId;
  },
});

export const update = mutation({
  args: {
    id: v.id("matters"),
    title: v.optional(v.string()),
    status: v.optional(v.string()),
    type: v.optional(v.string()),
    practiceArea: v.optional(v.string()),
    assignedAttorneyId: v.optional(v.string()),
    billingRate: v.optional(v.number()),
    description: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    await assertFirmWriter(ctx, userId!);
    const { id, ...updates } = args;
    const matter = await ctx.db.get(id);
    if (!matter || !(await canAccessUser(ctx, userId, matter.userId))) {
      throw new Error("Not authorized to update this matter");
    }
    await ctx.db.patch(id, updates);
    return id;
  },
});

export const close = mutation({
  args: { id: v.id("matters") },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    await assertFirmWriter(ctx, userId!);
    const matter = await ctx.db.get(args.id);
    if (!matter || !(await canAccessUser(ctx, userId, matter.userId))) {
      throw new Error("Not authorized to update this matter");
    }
    await ctx.db.patch(args.id, {
      status: "closed",
      closeDate: Date.now(),
    });
    return args.id;
  },
});

export const getByClient = query({
  args: { clientId: v.id("clients") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const all = await collectFirmMatters(ctx, userId!);
    return all.filter((m) => m.clientId === args.clientId);
  },
});

export const listByStatus = query({
  args: { status: v.string() },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const all = await collectFirmMatters(ctx, userId!);
    return all.filter((m) => m.status === args.status);
  },
});

// New function for widget system
export const getRecentMatters = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);

    const matters = (await collectFirmMatters(ctx, userId!))
      .sort((a, b) => b._creationTime - a._creationTime)
      .slice(0, args.limit || 5);

    // Get clients for each matter
    const mattersWithClients = await Promise.all(
      matters.map(async (matter) => {
        const client = await ctx.db.get(matter.clientId);
        return { ...matter, client };
      })
    );

    return mattersWithClients;
  },
});

export const updateStatus = mutation({
  args: {
    id: v.id("matters"),
    status: v.string(),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    await assertFirmWriter(ctx, userId!);
    const matter = await ctx.db.get(args.id);
    if (!matter || !(await canAccessUser(ctx, userId, matter.userId))) {
      throw new Error("Not authorized to update this matter");
    }
    await ctx.db.patch(args.id, {
      status: args.status,
    });

    // Server-side audit trail of status transitions (skips no-op changes).
    if ((matter.status ?? "") !== args.status) {
      await ctx.db.insert("matterStatusHistory", {
        userId: matter.userId ?? userId!,
        matterId: args.id,
        previousStatus: matter.status ?? "",
        newStatus: args.status,
        changedBy: userId!,
        changedAt: Date.now(),
      });
    }

    return args.id;
  },
});

export const deleteMatter = mutation({
  args: { id: v.id("matters") },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    await assertFirmWriter(ctx, userId!);
    const matter = await ctx.db.get(args.id);
    if (!matter || !(await canAccessUser(ctx, userId, matter.userId))) {
      throw new Error("Not authorized to delete this matter");
    }

    // Delete dependent records (owned by the matter's owner, not the actor).
    const ownerId = matter.userId ?? userId!;
    const relatedCollections = ["documents", "tasks", "appointments", "timeEntries", "invoices"] as const;
    for (const table of relatedCollections) {
      const records = await ctx.db
        .query(table)
        .withIndex("by_user", (q) => q.eq("userId", ownerId))
        .filter((q) => q.eq(q.field("matterId"), args.id))
        .collect();

      for (const record of records) {
        await ctx.db.delete(record._id);
      }
    }

    await ctx.db.delete(args.id);
    await auditServerEvent(ctx, {
      userId,
      activityType: "data_delete",
      entityType: "matter",
      entityId: args.id,
      entityName: matter.title,
      action: "deleteMatter",
    });
    return args.id;
  },
});

export const listActive = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const all = await collectFirmMatters(ctx, userId);
    const ACTIVE_STATUSES = new Set(["active", "open", "in_progress", "in-progress", "pending", "new"]);
    return all
      .filter((m) => ACTIVE_STATUSES.has((m.status ?? "").toLowerCase()))
      .sort((a, b) => (b.openDate ?? 0) - (a.openDate ?? 0));
  },
});
