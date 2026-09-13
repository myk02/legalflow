import { v } from "convex/values";
import { query, mutation, QueryCtx, MutationCtx } from "./_generated/server";
import { Doc, Id } from "./_generated/dataModel";
import { requireAuth, getAuthInfo } from "./auth";

/**
 * SINGLE portal API (merged portal.ts + portalEnhanced.ts, Phase 3c).
 *
 * - `getPortalData` is the one query every portal UI calls. With no args it
 *   resolves the client from the session (client-role Clerk claims); with an
 *   explicit `clientId` it serves staff previews via `assertClientAccess`.
 * - `getClientPortalData` / `getEnhancedPortalData` are deprecated aliases
 *   kept for one release so cached PWA clients keep working. New code must
 *   use `getPortalData`.
 * - Dropped with zero consumers: `getAttorneyAvailability`,
 *   `getClientPaymentMethods` (empty-list stub).
 */

async function assertClientAccess(
  ctx: QueryCtx | MutationCtx,
  clientId: Id<"clients">
): Promise<void> {
  const auth = await getAuthInfo(ctx);
  if (!auth) throw new Error("Not authenticated");

  const target = await ctx.db.get(clientId);
  if (!target) throw new Error("Client not found");

  if (auth.role === "client") {
    if (!auth.client || auth.client._id !== clientId) {
      throw new Error("Unauthorized");
    }
    return;
  }

  const staffRow = await ctx.db
    .query("users")
    .withIndex("by_clerk_id", (q) => q.eq("clerkId", auth.identity.subject))
    .first();
  if (!staffRow) throw new Error("Unauthorized");

  const teamMember = await ctx.db
    .query("teamMembers")
    .withIndex("by_email", (q) => q.eq("email", auth.identity.email ?? ""))
    .first();
  const isTeamMember = teamMember !== null && teamMember.status === "active";

  if (target.userId !== auth.identity.subject && !isTeamMember) {
    throw new Error("Unauthorized");
  }
}

type PortalPayload = {
  client: Doc<"clients">;
  matters: Doc<"matters">[];
  documents: Doc<"documents">[];
  invoices: Doc<"invoices">[];
  appointments: Doc<"appointments">[];
  messageThreads: Doc<"messageThreads">[];
  caseUpdates: Doc<"caseUpdates">[];
  sharedDocuments: Doc<"sharedDocuments">[];
  unreadMessages: number;
};

type PortalSuccess = { status: "ok" } & PortalPayload;
type PortalUnauthorized = { status: "unauthorized"; email: string | null };
type PortalMissingEmail = { status: "missingEmail" };

export type ClientPortalData = PortalSuccess | PortalUnauthorized | PortalMissingEmail;

/** Shared loader: everything a portal screen needs, all indexed reads. */
async function loadPortalPayload(ctx: QueryCtx, clientId: Id<"clients">): Promise<PortalPayload> {
  const client = await ctx.db.get(clientId);
  if (!client) throw new Error("Client not found");

  const matters = await ctx.db
    .query("matters")
    .withIndex("by_clientId", (q) => q.eq("clientId", clientId))
    .collect();

  const documents = await ctx.db
    .query("documents")
    .withIndex("by_clientId", (q) => q.eq("clientId", clientId))
    .collect();

  // Matter-linked files don't always carry clientId — pull each of the
  // client's own matters by index and dedupe (matter counts per client
  // are small, so this stays bounded).
  const matterDocs = await Promise.all(
    matters.map((m) =>
      ctx.db
        .query("documents")
        .withIndex("by_matterId", (q) => q.eq("matterId", m._id))
        .collect()
    )
  );
  const seenDocIds = new Set(documents.map((d) => d._id));
  for (const doc of matterDocs.flat()) {
    if (!seenDocIds.has(doc._id)) {
      seenDocIds.add(doc._id);
      documents.push(doc);
    }
  }

  const invoices = await ctx.db
    .query("invoices")
    .withIndex("by_clientId", (q) => q.eq("clientId", clientId))
    .order("desc")
    .collect();

  const appointments = await ctx.db
    .query("appointments")
    .withIndex("by_clientId", (q) => q.eq("clientId", clientId))
    .collect();

  const threads = await ctx.db
    .query("messageThreads")
    .withIndex("by_client", (q) => q.eq("clientId", clientId))
    .order("desc")
    .take(10);

  const caseUpdates = await ctx.db
    .query("caseUpdates")
    .withIndex("by_client", (q) => q.eq("clientId", clientId))
    .order("desc")
    .take(10);

  const sharedDocs = await ctx.db
    .query("sharedDocuments")
    .withIndex("by_client", (q) => q.eq("clientId", clientId))
    .order("desc")
    .collect();

  let unreadMessages = 0;
  for (const thread of threads) {
    const unreadCount = (thread.unreadCount || {}) as Record<string, number>;
    unreadMessages += unreadCount[clientId] || 0;
  }

  return {
    client,
    matters,
    documents,
    invoices,
    appointments,
    messageThreads: threads,
    caseUpdates,
    sharedDocuments: sharedDocs,
    unreadMessages,
  };
}

/** THE portal query. Omit `clientId` for session-derived client access. */
export const getPortalData = query({
  args: { clientId: v.optional(v.id("clients")) },
  handler: async (ctx, args): Promise<ClientPortalData> => {
    let clientId: Id<"clients">;
    if (args.clientId) {
      await assertClientAccess(ctx, args.clientId);
      clientId = args.clientId;
    } else {
      const auth = await requireAuth(ctx);
      const email = auth.identity.email?.toLowerCase() ?? null;
      if (!email) {
        return { status: "missingEmail" };
      }
      if (auth.role !== "client" || !auth.client || !auth.client.portalAccess) {
        return { status: "unauthorized", email };
      }
      clientId = auth.client._id;
    }
    return { status: "ok", ...(await loadPortalPayload(ctx, clientId)) };
  },
});

/** @deprecated Use `getPortalData` (no args). Kept for cached PWA clients. */
export const getClientPortalData = query({
  args: {},
  handler: async (ctx): Promise<ClientPortalData> => {
    const auth = await requireAuth(ctx);
    const email = auth.identity.email?.toLowerCase() ?? null;
    if (!email) {
      return { status: "missingEmail" };
    }
    if (auth.role !== "client" || !auth.client || !auth.client.portalAccess) {
      return { status: "unauthorized", email };
    }
    return { status: "ok", ...(await loadPortalPayload(ctx, auth.client._id)) };
  },
});

/** @deprecated Use `getPortalData({ clientId })`. Kept for cached PWA clients. */
export const getEnhancedPortalData = query({
  args: { clientId: v.id("clients") },
  handler: async (ctx, args) => {
    await assertClientAccess(ctx, args.clientId);
    const client = await ctx.db.get(args.clientId);
    if (!client) return null;
    return await loadPortalPayload(ctx, args.clientId);
  },
});

// Get appointment types available for self-scheduling
export const getAppointmentTypes = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const types = await ctx.db
      .query("appointmentTypes")
      .withIndex("by_active_selfsched", (q) =>
        q.eq("isActive", true).eq("allowSelfScheduling", true)
      )
      .collect();

    return types;
  },
});

// Book an appointment (client self-scheduling)
export const bookAppointment = mutation({
  args: {
    clientId: v.id("clients"),
    matterId: v.optional(v.id("matters")),
    appointmentTypeId: v.id("appointmentTypes"),
    start: v.number(),
    notes: v.optional(v.string()),
    location: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await assertClientAccess(ctx, args.clientId);
    // Get appointment type
    const appointmentType = await ctx.db.get(args.appointmentTypeId);
    if (!appointmentType) throw new Error("Invalid appointment type");

    if (args.matterId) {
      const matter = await ctx.db.get(args.matterId);
      if (!matter || matter.clientId !== args.clientId) {
        throw new Error("Unauthorized");
      }
    }

    const end = args.start + appointmentType.duration * 60 * 1000;

    // Check if time slot is available (indexed range on start)
    const existingAppointments = await ctx.db
      .query("appointments")
      .withIndex("by_start", (q) => q.gte("start", args.start).lte("start", end))
      .collect();

    if (existingAppointments.length > 0) {
      throw new Error("Time slot is not available");
    }

    // Create appointment
    const auth = await getAuthInfo(ctx);
    const owningUserId =
      auth?.role === "client"
        ? auth.client?.userId ?? args.clientId
        : auth?.identity.subject ?? args.clientId;
    const appointmentId = await ctx.db.insert("appointments", {
      userId: owningUserId,
      clientId: args.clientId,
      matterId: args.matterId,
      start: args.start,
      end,
      title: appointmentType.name,
      type: appointmentType.name,
      location: args.location || "Video Call",
      attendees: [],
      notes: args.notes,
      reminderSent: false,
      createdDate: Date.now(),
      eventType: "meeting",
      color: appointmentType.color,
    });

    return appointmentId;
  },
});

// Get client portal access info
export const getClientPortalAccess = query({
  args: { clientId: v.id("clients") },
  handler: async (ctx, args) => {
    await assertClientAccess(ctx, args.clientId);
    const access = await ctx.db
      .query("clientPortalAccess")
      .withIndex("by_client", (q) => q.eq("clientId", args.clientId))
      .first();

    return access;
  },
});

// Update portal preferences
export const updatePortalPreferences = mutation({
  args: {
    clientId: v.id("clients"),
    preferences: v.object({
      emailNotifications: v.boolean(),
      smsNotifications: v.boolean(),
      language: v.optional(v.string()),
      timezone: v.optional(v.string()),
    }),
  },
  handler: async (ctx, args) => {
    await assertClientAccess(ctx, args.clientId);
    const access = await ctx.db
      .query("clientPortalAccess")
      .withIndex("by_client", (q) => q.eq("clientId", args.clientId))
      .first();

    if (access) {
      await ctx.db.patch(access._id, {
        preferences: args.preferences,
        updatedAt: Date.now(),
      });
    }
  },
});

// Generate a storage upload URL for a portal client. The staff-only
// upload.generateUploadUrl rejects client-role identities, which broke the
// portal Documents tab entirely.
export const generatePortalUploadUrl = mutation({
  args: { clientId: v.id("clients") },
  handler: async (ctx, args) => {
    await assertClientAccess(ctx, args.clientId);
    return await ctx.storage.generateUploadUrl();
  },
});

// Upload document from client portal
export const uploadClientDocument = mutation({
  args: {
    clientId: v.id("clients"),
    matterId: v.optional(v.id("matters")),
    fileName: v.string(),
    fileType: v.string(),
    storageId: v.string(),
    description: v.optional(v.string()),
    category: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await assertClientAccess(ctx, args.clientId);

    if (args.matterId) {
      const matter = await ctx.db.get(args.matterId);
      if (!matter || matter.clientId !== args.clientId) {
        throw new Error("Unauthorized");
      }
    }

    // Basic guardrails on what clients can attach.
    const allowedExtensions = [".pdf", ".doc", ".docx", ".jpg", ".jpeg", ".png"];
    const lowerName = args.fileName.toLowerCase();
    if (!allowedExtensions.some((ext) => lowerName.endsWith(ext))) {
      throw new Error("File type not allowed. Accepted: PDF, DOC, DOCX, JPG, PNG");
    }

    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    // Attribute the file to the firm owner so it shows up in the firm's
    // documents list (documents are scoped by owning userId).
    const target = await ctx.db.get(args.clientId);
    const firmUserId = target?.userId ?? identity.subject;

    const storageUrl = await ctx.storage.getUrl(args.storageId);

    const documentId = await ctx.db.insert("documents", {
      userId: firmUserId,
      clientId: args.clientId,
      matterId: args.matterId,
      fileName: args.fileName,
      fileType: args.fileType,
      uploadDate: Date.now(),
      uploadedBy: identity.name || identity.email || "Client",
      tags: args.category ? [args.category] : [],
      version: 1,
      storageId: args.storageId,
      storageUrl: storageUrl ?? undefined,
      description: args.description,
    });

    return documentId;
  },
});

// Task list for one of the client's own matters — powers live progress
// bars in the portal (tasks.listByMatter is staff-only).
export const getMatterTasks = query({
  args: {
    clientId: v.id("clients"),
    matterId: v.id("matters"),
  },
  handler: async (ctx, args) => {
    await assertClientAccess(ctx, args.clientId);

    const matter = await ctx.db.get(args.matterId);
    if (!matter || matter.clientId !== args.clientId) {
      throw new Error("Unauthorized");
    }

    // Only expose what the client needs to see progress — not internal notes.
    const tasks = await ctx.db
      .query("tasks")
      .withIndex("by_matterId", (q) => q.eq("matterId", args.matterId))
      .collect();

    return tasks.map((t) => ({
      _id: t._id,
      title: t.title,
      status: t.status,
      dueDate: t.dueDate,
      priority: t.priority,
    }));
  },
});

// Ensure the caller's own invoice has a public payment token, then the
// portal can route to the shared tokenized pay page (M-PESA / card).
export const ensureInvoiceTokenForClient = mutation({
  args: {
    clientId: v.id("clients"),
    invoiceId: v.id("invoices"),
  },
  handler: async (ctx, args) => {
    await assertClientAccess(ctx, args.clientId);

    const invoice = await ctx.db.get(args.invoiceId);
    if (!invoice || invoice.clientId !== args.clientId) {
      throw new Error("Unauthorized");
    }
    if (invoice.publicToken) return invoice.publicToken;

    const random =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
    const token = `inv_${random.replace(/-/g, "")}`;
    await ctx.db.patch(invoice._id, { publicToken: token });
    return token;
  },
});
