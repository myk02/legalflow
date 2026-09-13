import { v } from "convex/values";
import { mutation, query, internalQuery } from "./_generated/server";
import { requireStaff, requireActiveStaff, getAuthUserId } from "./auth";
import { api } from "./_generated/api";

/**
 * The firm owner is the earliest-registered user on this deployment.
 * Public website leads are attributed to them so leads never leak
 * across firms. Returns null when nobody has registered yet.
 */
async function getFirmOwnerClerkId(ctx: any): Promise<string | null> {
  const users = await ctx.db.query("users").collect();
  if (users.length === 0) return null;
  const owner = users.reduce((a: any, b: any) =>
    (a.createdAt ?? a._creationTime) <= (b.createdAt ?? b._creationTime) ? a : b
  );
  return owner.clerkId ?? null;
}

/** May this caller act on a lead? Own leads always; unclaimed public leads only for the owner. */
async function canAccessLead(ctx: any, userId: string, leadUserId?: string | null): Promise<boolean> {
  if (!leadUserId) return false;
  if (leadUserId === userId) return true;
  if (leadUserId !== "public_lead") return false;
  return (await getFirmOwnerClerkId(ctx)) === userId || userId === "public_lead";
}

// Public: submit intake lead (no auth required)
// For public leads, userId will be null or we can use a placeholder
export const submitIntake = mutation({
  args: {
    name: v.string(),
    email: v.string(),
    phone: v.optional(v.string()),
    practiceArea: v.optional(v.string()),
    details: v.optional(v.string()),
    preferredStart: v.optional(v.number()),
    preferredEnd: v.optional(v.number()),
    source: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    // For authenticated submissions, use the caller's id. For public
    // submissions, attribute the lead to the firm owner so it never leaks
    // across firms; fall back to a shared placeholder pre-registration.
    const now = Date.now();

    // Try to get userId from auth, but allow public submission
    let userId: string | null = null;
    try {
      const identity = await ctx.auth.getUserIdentity();
      if (identity) {
        userId = identity.subject || identity.tokenIdentifier?.split("|")[1] || identity.tokenIdentifier;
      }
    } catch {
      // No auth, it's a public submission
    }

    if (!userId) {
      userId = (await getFirmOwnerClerkId(ctx)) || "public_lead";
    }

    // Basic rate limiting: max 5 leads per email per hour in this bucket
    const recentLeads = await ctx.db
      .query("leads")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .take(50);
    const recentFromSameEmail = recentLeads.filter(
      (l) => l.email?.toLowerCase() === args.email.toLowerCase() &&
             l.createdAt > now - 3600000 &&
             l.status === "new"
    );
    if (recentFromSameEmail.length >= 5) {
      throw new Error("Too many submissions from this email. Please try again later.");
    }

    const leadId = await ctx.db.insert("leads", {
      userId,
      ...args,
      status: "new",
      createdAt: now,
      updatedAt: now,
      conflictCheckId: undefined,
      clientId: undefined,
      matterId: undefined,
    });
    return leadId;
  },
});

// Staff: convert a lead into a client + matter and optionally enable portal
export const convertLead = mutation({
  args: {
    leadId: v.id("leads"),
    matterTitle: v.string(),
    matterType: v.string(),
    practiceArea: v.string(),
    assignedAttorneyId: v.optional(v.string()),
    billingRate: v.optional(v.number()),
    portalAccess: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);

    const lead = await ctx.db.get(args.leadId);
    if (!lead) throw new Error("Lead not found");

    if (!(await canAccessLead(ctx, userId!, lead.userId))) {
      throw new Error("Not authorized to convert this lead");
    }

    const clientId = await ctx.db.insert("clients", {
      userId: userId!,
      name: lead.name ?? "",
      email: (lead.email ?? "").toLowerCase(),
      phone: lead.phone,
      address: undefined,
      company: undefined,
      intakeDate: Date.now(),
      billingPreferences: undefined,
      portalAccess: Boolean(args.portalAccess),
      conflictCheckStatus: "pending",
    });

    const matterId = await ctx.db.insert("matters", {
      userId: userId!,
      clientId,
      title: args.matterTitle,
      type: args.matterType,
      status: "open",
      openDate: Date.now(),
      closeDate: undefined,
      assignedAttorneyId: args.assignedAttorneyId,
      practiceArea: args.practiceArea,
      customFields: {},
      billingRate: args.billingRate,
      description: lead.details,
    });

    // Seed tasks from the practice-area matter template so a converted
    // lead arrives as a staffed matter, not an empty shell.
    let seededTasks = 0;
    const matterTemplate = await ctx.db
      .query("matterTemplates")
      .withIndex("by_practice_area", (q) => q.eq("practiceArea", args.practiceArea))
      .first();
    if (matterTemplate) {
      for (const t of matterTemplate.taskTemplates) {
        await ctx.db.insert("tasks", {
          userId: userId!,
          matterId,
          assignedTo: args.assignedAttorneyId,
          title: t.title,
          description: t.description,
          dueDate: Date.now() + t.daysFromStart * 24 * 60 * 60 * 1000,
          priority: t.priority,
          status: "pending",
          createdBy: userId!,
          createdDate: Date.now(),
        });
        seededTasks++;
      }
      await ctx.db.patch(matterTemplate._id, {
        usageCount: matterTemplate.usageCount + 1,
      });
    }

    const conflictsFound: Array<{ type: string; description: string; relatedClientId?: any; relatedMatterId?: any; severity: string; }> = [];
    const existingSameEmail = (await ctx.db.query("clients")
      .withIndex("by_email", (q) => q.eq("email", (lead.email ?? "").toLowerCase()))
      .collect())
      .filter((client) => client._id !== clientId);
    if (existingSameEmail.length > 0) {
      conflictsFound.push({ type: "same_email", description: `Existing client with email ${lead.email}`, severity: "medium" });
    }
    const allClients = await ctx.db.query("clients").withIndex("by_user", (q) => q.eq("userId", userId!)).collect();
    for (const other of allClients) {
      if (other._id === clientId) continue;
      const na = (lead.name ?? "").toLowerCase().replace(/[^a-z0-9\s]/g, "").trim();
      const nb = other.name.toLowerCase().replace(/[^a-z0-9\s]/g, "").trim();
      if (na && nb && na !== nb && (na.includes(nb) || nb.includes(na))) {
        conflictsFound.push({ type: "similar_name", description: `Potential name match with existing client: "${other.name}"`, relatedClientId: other._id as any, severity: "medium" });
      }
    }
    const status = conflictsFound.length ? "potential_conflict" : "clear";
    const conflictCheckId = await ctx.db.insert("conflictChecks", {
      userId: userId!,
      clientId,
      matterId,
      checkType: "intake_auto",
      status,
      conflictsFound,
      performedBy: "system",
      performedDate: Date.now(),
    });

    let appointmentId: any | undefined = undefined;
    if (lead.preferredStart && lead.preferredEnd) {
      appointmentId = await ctx.db.insert("appointments", {
        userId: userId!,
        matterId,
        clientId,
        start: lead.preferredStart,
        end: lead.preferredEnd,
        title: "Initial Consultation",
        type: "consultation",
        location: undefined,
        attendees: [],
        notes: lead.details,
        reminderSent: false,
        createdDate: Date.now(),
      });
    }

    const engTemplates = await ctx.db
      .query("documentTemplates")
      .withIndex("by_category", (q) => q.eq("category", "letter"))
      .collect();
    const engagementTemplate = engTemplates.find(t => t.isActive && t.category === "letter" && /engagement/i.test(t.name ?? ""));
    let engagementDocId: any | undefined = undefined;
    if (engagementTemplate) {
      const variables: Record<string, any> = {
        client_name: lead.name,
        client_email: lead.email,
        practice_area: args.practiceArea,
        matter_title: args.matterTitle,
        date: new Date().toLocaleDateString(),
      };
      engagementDocId = await ctx.db.insert("generatedDocuments", {
        userId: userId!,
        templateId: engagementTemplate._id as any,
        matterId,
        clientId,
        documentName: `Engagement Letter - ${lead.name}`,
        generatedContent: engagementTemplate.templateContent,
        variables,
        generatedBy: userId!,
        generatedDate: Date.now(),
        status: "draft",
        storageUrl: undefined,
      });
      await ctx.db.patch(engagementTemplate._id as any, { usageCount: engagementTemplate.usageCount + 1 });
    }

    // Send welcome email to the new client
    const firstName = (lead.name ?? "").split(" ")[0];
    const lastName = (lead.name ?? "").split(" ").slice(1).join(" ");
    ctx.scheduler.runAfter(0, api.email.actions.sendClientWelcomeEmail, {
      clientFirstName: firstName,
      clientLastName: lastName,
      clientEmail: lead.email ?? "",
      clientPhone: lead.phone,
      matterType: args.matterType,
      matterNumber: matterId,
    });

    if (appointmentId) {
      const subject = "Consultation Scheduled";
      const content = `Hello ${lead.name},\n\nYour initial consultation has been scheduled.\nWhen: ${new Date(lead.preferredStart!).toLocaleString()}\nTopic: ${args.matterTitle}\n\nWe look forward to speaking with you.\n`;
      await ctx.db.insert("communicationLog", {
        clientId,
        matterId,
        type: "email",
        subject,
        content,
        sentBy: "system",
        sentTo: lead.email,
        sentDate: Date.now(),
        status: "queued",
        automationRuleId: undefined,
      });
    }

    await ctx.db.patch(args.leadId, {
      status: "converted",
      updatedAt: Date.now(),
      clientId,
      matterId,
      conflictCheckId,
    });

    return { clientId, matterId, conflictCheckId, conflictStatus: status, seededTasks };
  },
});

// Staff: get lead status
export const getLead = query({
  args: { id: v.id("leads") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const lead = await ctx.db.get(args.id);
    if (!lead) return null;
    // Allow access to own leads or public leads owned by this firm
    if (!(await canAccessLead(ctx, userId!, lead.userId))) {
      return null;
    }
    return lead;
  },
});

// Internal: list all leads (no auth required - for cron jobs and internal actions)
export const listAllLeads = internalQuery({
  args: { status: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const all = await ctx.db
      .query("leads")
      .order("desc")
      .collect();
    return args.status ? all.filter(l => l.status === args.status) : all;
  },
});

export const listLeads = query({
  args: { status: v.optional(v.string()) },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const items = await ctx.db
      .query("leads")
      .withIndex("by_user", (q) => q.eq("userId", userId!))
      .order("desc")
      .collect();
    // Include unclaimed public leads only for the firm owner (single-firm pool)
    let allItems = items;
    if ((await getFirmOwnerClerkId(ctx)) === userId) {
      const publicLeads = await ctx.db
        .query("leads")
        .withIndex("by_user", (q) => q.eq("userId", "public_lead"))
        .order("desc")
        .collect();
      allItems = [...items, ...publicLeads];
    }
    return args.status ? allItems.filter(i => i.status === args.status) : allItems;
  },
});

export const updateLeadStatus = mutation({
  args: { id: v.id("leads"), status: v.string() },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const lead = await ctx.db.get(args.id);
    if (!lead) throw new Error("Lead not found");
    if (!(await canAccessLead(ctx, userId!, lead.userId))) {
      throw new Error("Not authorized to update this lead");
    }
    await ctx.db.patch(args.id, { status: args.status, updatedAt: Date.now() });
  },
});

// Alias for compatibility with pipeline view
export const updateStatus = mutation({
  args: { id: v.id("leads"), status: v.string() },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const lead = await ctx.db.get(args.id);
    if (!lead) throw new Error("Lead not found");
    if (!(await canAccessLead(ctx, userId!, lead.userId))) {
      throw new Error("Not authorized to update this lead");
    }
    await ctx.db.patch(args.id, { status: args.status, updatedAt: Date.now() });
    return args.id;
  },
});

// Update lead (for email tracking)
export const update = mutation({
  args: {
    id: v.id("leads"),
    lastEmailSent: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const { id, ...updates } = args;
    const lead = await ctx.db.get(id);
    if (!lead || !(await canAccessLead(ctx, userId!, lead.userId))) {
      throw new Error("Not authorized to update this lead");
    }
    await ctx.db.patch(id, updates);
  },
});

export const getLeadAnalytics = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const leads = await ctx.db
      .query("leads")
      .withIndex("by_user", (q) => q.eq("userId", userId!))
      .collect();
    let all = leads;
    if ((await getFirmOwnerClerkId(ctx)) === userId) {
      const publicLeads = await ctx.db
        .query("leads")
        .withIndex("by_user", (q) => q.eq("userId", "public_lead"))
        .collect();
      all = [...leads, ...publicLeads];
    }

    const bySource: Record<string, { total: number; converted: number; totalTimeToConvert: number }> = {};
    for (const lead of all) {
      const src = lead.source || "direct";
      if (!bySource[src]) bySource[src] = { total: 0, converted: 0, totalTimeToConvert: 0 };
      bySource[src].total++;
      if (lead.status === "converted" && lead.clientId) {
        bySource[src].converted++;
        bySource[src].totalTimeToConvert += (lead.updatedAt - lead.createdAt);
      }
    }

    const totalLeads = all.length;
    const convertedLeads = all.filter((l) => l.status === "converted").length;
    const avgTimeToConvert = convertedLeads > 0
      ? all
          .filter((l) => l.status === "converted")
          .reduce((sum, l) => sum + (l.updatedAt - l.createdAt), 0) / convertedLeads
      : 0;

    return {
      totalLeads,
      convertedLeads,
      conversionRate: totalLeads > 0 ? convertedLeads / totalLeads : 0,
      avgTimeToConvertMs: avgTimeToConvert,
      bySource: Object.entries(bySource).map(([source, data]) => ({
        source,
        total: data.total,
        converted: data.converted,
        conversionRate: data.total > 0 ? data.converted / data.total : 0,
        avgTimeToConvertMs: data.converted > 0 ? data.totalTimeToConvert / data.converted : 0,
      })),
    };
  },
});
