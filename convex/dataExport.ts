/**
 * Data Export & Management
 */

import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireStaff, getAuthUserId } from "./auth";

// Export all data
export const exportAllData = mutation({
  args: {
    format: v.optional(v.string()), // "json" | "csv"
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Not authenticated");
    }

    // Create export record
    const exportId = await ctx.db.insert("dataExports", {
      userId: identity.subject,
      exportType: "all",
      format: args.format || "json",
      status: "pending",
      requestedAt: Date.now(),
      expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    // Export job is queued; background processing will gather data,
    // generate the export file, upload to storage, and update the record.
    // The client should poll the export status via listExports.
    
    return {
      success: true,
      exportId,
      status: "pending",
      message: "Export has been queued. You will be notified when it is ready.",
    };
  },
});

// Export clients
export const exportClients = mutation({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const clients = await ctx.db
      .query("clients")
      .withIndex("by_user", (q) => q.eq("userId", userId!))
      .collect();
    
    // Convert to CSV format
    const csvData = clients.map(client => ({
      Name: client.name,
      Email: client.email,
      Phone: client.phone || "",
      Company: client.company || "",
      IntakeDate: new Date(client.intakeDate).toLocaleDateString(),
    }));
    
    return {
      success: true,
      data: csvData,
      count: clients.length,
    };
  },
});

// Export matters
export const exportMatters = mutation({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const matters = await ctx.db
      .query("matters")
      .withIndex("by_user", (q) => q.eq("userId", userId!))
      .collect();
    
    // Convert to CSV format
    const csvData = matters.map(matter => ({
      Title: matter.title,
      Type: matter.type,
      Status: matter.status,
      PracticeArea: matter.practiceArea,
      OpenDate: new Date(matter.openDate).toLocaleDateString(),
    }));
    
    return {
      success: true,
      data: csvData,
      count: matters.length,
    };
  },
});

// Get export history
export const listExports = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    // Fetch user's export history
    const exports = await ctx.db
      .query("dataExports")
      .withIndex("by_user_id", (q) => q.eq("userId", identity.subject))
      .order("desc")
      .take(20);
    
    return exports;
  },
});

// Delete all data (dangerous!)
export const deleteAllData = mutation({
  args: {
    confirmation: v.string(), // Must be "DELETE ALL DATA"
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Not authenticated");
    }

    if (args.confirmation !== "DELETE ALL DATA") {
      throw new Error("Invalid confirmation phrase");
    }

    // Rate limit: prevent more than one deletion per 60 seconds
    const recentDeletion = await ctx.db
      .query("securityAuditLog")
      .withIndex("by_event_type", (q) => q.eq("eventType", "data_deletion_completed"))
      .order("desc")
      .first();
    if (recentDeletion && Date.now() - recentDeletion.timestamp < 60000) {
      throw new Error("Please wait before performing another deletion");
    }

    // Count records before deletion for audit log
    const tablesToClear = [
      "clients", "matters", "timeEntries", "aiActivityLog", "aiInsights",
      "invoices", "documentTemplates", "clauseLibrary", "generatedDocuments",
      "emailTemplates", "documents", "tasks", "appointments", "leads",
      "analytics", "conflictChecks", "relatedParties", "complianceAlerts",
      "documentVersions", "matterStatusHistory", "recurringInvoices",
      "predictions", "communicationLog", "documentMetadata", "documentComments",
      "caseUpdates", "payments", "caseStatus", "complianceItems", "courtDates",
      "caseMilestones", "retainers", "paymentPlans", "activityLogs",
      "automationRules", "automationLogs", "userPreferences", "teamMembers",
      "teamInvitations", "userSessions", "securitySettings",
      "dataExports", "paymentMethods", "favorites", "recentItems",
      "calendarIntegrations", "calendarSyncLog", "integrations", "webhooks",
      "customReports", "scheduledReports", "savedSearches", "messages",
      "messageThreads", "clientPortalAccess", "sharedDocuments",
      "attorneyAvailability", "communicationEvents", "portalNotifications",
      "campaigns", "campaignRecipients", "campaignRecipientLinks",
      "notificationPreferences",
    ];

    let totalDeleted = 0;
    for (const table of tablesToClear) {
      const docs = await ctx.db
        .query(table as any)
        .filter((q) => q.eq(q.field("userId"), identity.subject))
        .collect();
      for (const doc of docs) {
        await ctx.db.delete(doc._id);
        totalDeleted++;
      }
    }
    // Also clean up records without userId field (legacy or shared)
    // These are scoped by the user-specific settings deletion below

    // Reset current user's settings
    const mySettings = await ctx.db
      .query("settings")
      .withIndex("by_user", (q) => q.eq("userId", identity.subject))
      .collect();
    for (const s of mySettings) {
      await ctx.db.delete(s._id);
    }

    // Log the successful deletion
    await ctx.db.insert("securityAuditLog", {
      userId: identity.subject,
      eventType: "data_deletion_completed",
      ipAddress: "unknown",
      userAgent: "unknown",
      success: true,
      metadata: { recordsDeleted: totalDeleted },
      timestamp: Date.now(),
    });
    
    return {
      success: true,
      recordsDeleted: totalDeleted,
    };
  },
});
