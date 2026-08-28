import { v } from "convex/values";
import { internalMutation } from "../_generated/server";

export const migrateUserIdFields = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    let count = 0;

    const tables = [
      "clients",
      "matters", 
      "documents",
      "tasks",
      "appointments",
      "invoices",
      "timeEntries",
      "payments",
      "leads",
      "caseUpdates",
      "caseStatus",
      "caseMilestones",
      "courtDates",
      "complianceItems",
      "complianceAlerts",
      "conflictChecks",
      "analytics",
      "predictions",
      "documentTemplates",
      "clauseLibrary",
      "generatedDocuments",
      "emailTemplates",
      "documentVersions",
      "matterStatusHistory",
      "recurringInvoices",
      "automationRules",
      "deadlineRules",
      "aiActivityLog",
      "aiInsights",
      "activityLogs",
      "userPreferences",
      "favorites",
      "recentItems",
      "paymentPlans",
      "retainers",
      "calendarIntegrations",
      "paymentMethods",
      "dataExports",
      "teamMembers",
      "userSessions",
      "securitySettings",
      "securityAuditLog",
      "integrations",
      "webhooks",
      "savedSearches",
      "attorneyAvailability",
    ];

    for (const table of tables) {
      try {
        const records = await ctx.db.query(table as any).collect();
        for (const record of records) {
          // Check if userId is missing, null, undefined, or empty string
          const needsUpdate = !record.userId || record.userId === null || record.userId === undefined || record.userId === "";
          if (needsUpdate) {
            await ctx.db.patch(record._id, { userId: "legacy" } as any);
            count++;
          }
        }
      } catch (e) {
        console.log(`Error processing ${table}: ${e}`);
      }
    }

    return { message: `Migrated ${count} records to add userId`, count };
  },
});

// Direct patch for specific record (use with --args '{"id":"..."}')
export const patchSpecificRecord = internalMutation({
  args: {},
  handler: async (ctx) => {
    // Hardcoded client ID from the error
    const targetId = "kn72hdsda8mtfczaj4pqt1k94d870gte";
    await ctx.db.patch(targetId as any, { userId: "legacy" } as any);
    return { success: true, id: targetId };
  },
});