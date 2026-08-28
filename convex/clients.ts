import { v } from "convex/values";
import { mutation, query, action } from "./_generated/server";
import { requireStaff, requireActiveStaff, getAuthUserId, validateString, validateOptionalString } from "./auth";
import { api } from "./_generated/api";
import { emailConfig } from "./email/config";
import { canAccessUser, assertFirmWriter, getFirmUserIds } from "./lib/firmScope";
import { auditServerEvent } from "./lib/serverAudit";

/** Fetch clients across every user in the caller's firm. */
async function collectFirmClients(ctx: any, userId: string) {
  const ids = await getFirmUserIds(ctx, userId);
  const all = [];
  for (const uid of ids) {
    all.push(
      ...(await ctx.db
        .query("clients")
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
    return await collectFirmClients(ctx, userId!);
  },
});

/** Clients with related matters — used by Settings → Integrations email workspace */
export const listWithMattersForEmail = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const [clients, firmIds] = await Promise.all([
      collectFirmClients(ctx, userId!),
      getFirmUserIds(ctx, userId!),
    ]);

    const mattersByClient = new Map<string, any[]>();
    for (const uid of firmIds) {
      const matters = await ctx.db
        .query("matters")
        .withIndex("by_user", (q) => q.eq("userId", uid))
        .collect();
      for (const m of matters) {
        const list = mattersByClient.get(m.clientId) ?? [];
        list.push(m);
        mattersByClient.set(m.clientId, list);
      }
    }

    const enriched = clients.map((client) => {
      const matters = mattersByClient.get(client._id) ?? [];
      return {
        ...client,
        matters: matters.map((m) => ({
          _id: m._id,
          title: m.title,
          type: m.type,
          status: m.status,
          practiceArea: m.practiceArea,
          openDate: m.openDate,
          closeDate: m.closeDate,
          nextDeadline: m.nextDeadline,
          description: m.description,
          opposingParty: m.opposingParty,
          court: m.court,
          judge: m.judge,
          priority: m.priority,
        })),
      };
    });

    return enriched.sort((a, b) => a.name.localeCompare(b.name));
  },
});

export const getById = query({
  args: { id: v.id("clients") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const client = await ctx.db.get(args.id);
    if (!client || !(await canAccessUser(ctx, userId, client.userId))) {
      return null;
    }
    return client;
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    email: v.string(),
    phone: v.optional(v.string()),
    address: v.optional(v.string()),
    company: v.optional(v.string()),
    billingPreferences: v.optional(v.object({
      rate: v.number(),
      currency: v.string(),
      paymentTerms: v.string(),
    })),
    firstName: v.optional(v.string()),
    lastName: v.optional(v.string()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    await assertFirmWriter(ctx, userId!);
    validateString(args.name, "name", 200);
    validateString(args.email, "email", 320);
    validateOptionalString(args.phone, "phone", 50);
    validateOptionalString(args.address, "address", 500);
    validateOptionalString(args.company, "company", 200);
    validateOptionalString(args.firstName, "firstName", 200);
    validateOptionalString(args.lastName, "lastName", 200);
    validateOptionalString(args.notes, "notes", 5000);
    const clientId = await ctx.db.insert("clients", {
      ...args,
      userId: userId!,
      intakeDate: Date.now(),
      portalAccess: false,
      conflictCheckStatus: "pending",
    });
    await auditServerEvent(ctx, {
      userId,
      activityType: "data_create",
      entityType: "client",
      entityId: clientId,
      entityName: args.name,
    });
    return clientId;
  },
});

export const createWithWelcomeEmail = action({
  args: {
    name: v.string(),
    email: v.string(),
    phone: v.optional(v.string()),
    address: v.optional(v.string()),
    company: v.optional(v.string()),
    billingPreferences: v.optional(v.object({
      rate: v.number(),
      currency: v.string(),
      paymentTerms: v.string(),
    })),
    firstName: v.optional(v.string()),
    lastName: v.optional(v.string()),
    // Matter information for welcome email
    matterType: v.string(),
    matterTitle: v.optional(v.string()),
    // Attorney information
    assignedAttorneyName: v.optional(v.string()),
    assignedAttorneyEmail: v.optional(v.string()),
    assignedAttorneyPhone: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<string> => {
    // Create the client first
    const { matterType, matterTitle, assignedAttorneyName, assignedAttorneyEmail, assignedAttorneyPhone, ...clientData } = args;

    const clientId: any = await ctx.runMutation(api.clients.create, clientData);

    // Get the created client to access the ID string
    const client = await ctx.runQuery(api.clients.getById, { id: clientId });

    if (!client) {
      throw new Error("Failed to retrieve created client");
    }

    // Prepare client data for webhook
    const firstName = args.firstName || args.name.split(' ')[0];
    const lastName = args.lastName || args.name.split(' ').slice(1).join(' ');

    // Get authenticated user ID
    const identity = await ctx.auth.getUserIdentity();
    const userId = identity?.subject || identity?.tokenIdentifier?.split("|")[1] || identity?.tokenIdentifier;

    // Send welcome email via AI-powered action
    try {
      await ctx.scheduler.runAfter(0, api.email.aiActions.sendAiClientWelcome, {
        to: args.email,
        clientFirstName: firstName,
        clientLastName: lastName,
        matterType: matterType,
        matterTitle: matterTitle,
        matterNumber: clientId,
        assignedAttorneyName: assignedAttorneyName,
        assignedAttorneyEmail: assignedAttorneyEmail,
        assignedAttorneyPhone: assignedAttorneyPhone,
        userId: userId,
      });
    } catch (error) {
      console.error('Failed to schedule welcome email:', error);
    }

    return clientId;
  },
});

export const update = mutation({
  args: {
    id: v.id("clients"),
    name: v.optional(v.string()),
    email: v.optional(v.string()),
    phone: v.optional(v.string()),
    address: v.optional(v.string()),
    company: v.optional(v.string()),
    portalAccess: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    await assertFirmWriter(ctx, userId!);
    const { id, ...updates } = args;
    const client = await ctx.db.get(id);
    if (!client || !(await canAccessUser(ctx, userId, client.userId))) {
      throw new Error("Not authorized to update this client");
    }
    await ctx.db.patch(id, updates);
    return id;
  },
});

export const sendPortalInvite = action({
  args: { clientId: v.id("clients") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const userId = identity.subject || identity.tokenIdentifier?.split("|")[1] || identity.tokenIdentifier;

    const client = await ctx.runQuery(api.clients.getById, { id: args.clientId });
    if (!client || client.userId !== userId) {
      throw new Error("Not authorized");
    }

    const portalUrl = `${emailConfig.appUrl}/portal`;
    const firstName = client.firstName || client.name.split(" ")[0];
    const html = `
      <h1>Your Client Portal Is Ready</h1>
      <p>Dear ${firstName},</p>
      <p>Your secure client portal has been activated. You can now:</p>
      <ul>
        <li>View case updates and status</li>
        <li>Access and upload documents</li>
        <li>Review invoices and make payments</li>
        <li>Communicate securely with your legal team</li>
      </ul>
      <div style="text-align:center;margin:30px 0">
        <a href="${portalUrl}" style="display:inline-block;background:#2563eb;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:600">Access Your Portal</a>
      </div>
      <p>If you have any questions, please contact our office.</p>
      <p>Regards,<br/>${emailConfig.firm.name}</p>
    `;

    await ctx.runAction(api.email.actions.sendEmail, {
      to: client.email,
      subject: `Your ${emailConfig.firm.name} Client Portal Is Ready`,
      html,
    });
  },
});

export const search = query({
  args: { searchTerm: v.string() },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const clients = await collectFirmClients(ctx, userId!);
    const term = args.searchTerm.toLowerCase();
    return clients.filter(
      (client) =>
        client.name.toLowerCase().includes(term) ||
        client.email.toLowerCase().includes(term) ||
        (client.company && client.company.toLowerCase().includes(term))
    );
  },
});

export const deleteClient = mutation({
  args: { id: v.id("clients") },
  handler: async (ctx, args) => {
    await requireActiveStaff(ctx);
    const userId = await getAuthUserId(ctx);
    await assertFirmWriter(ctx, userId!);
    const client = await ctx.db.get(args.id);
    if (!client || !(await canAccessUser(ctx, userId, client.userId))) {
      throw new Error("Not authorized to delete this client");
    }

    // Matters may be owned by any firm member — check across the firm.
    const firmMatters = await ctx.db
      .query("matters")
      .withIndex("by_user", (q) => q.eq("userId", client.userId!))
      .filter((q) => q.eq(q.field("clientId"), args.id))
      .collect();

    if (firmMatters.length > 0) {
      throw new Error("Cannot delete a client with existing matters. Please remove their matters first.");
    }

    const relatedTables = ["documents", "appointments"] as const;
    for (const table of relatedTables) {
      const records = await ctx.db
        .query(table)
        .withIndex("by_user", (q) => q.eq("userId", client.userId!))
        .filter((q) => q.eq(q.field("clientId"), args.id))
        .collect();

      for (const record of records) {
        await ctx.db.delete(record._id);
      }
    }

    await ctx.db.delete(args.id);
    await auditServerEvent(ctx, {
      userId,
      activityType: "data_delete",
      entityType: "client",
      entityId: args.id,
      entityName: client.name,
      action: "deleteClient",
    });
    return args.id;
  },
});
