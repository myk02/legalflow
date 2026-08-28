import { v } from "convex/values";
import { mutation, query } from "../_generated/server";
import { Id } from "../_generated/dataModel";

// Create a new custom report
export const create = mutation({
  args: {
    name: v.string(),
    description: v.optional(v.string()),
    dataSource: v.string(),
    fields: v.array(v.string()),
    filters: v.array(v.object({
      field: v.string(),
      operator: v.string(),
      value: v.any(),
    })),
    groupBy: v.optional(v.string()),
    sortBy: v.object({
      field: v.string(),
      direction: v.string(),
    }),
    visualization: v.optional(v.object({
      type: v.string(),
      xAxis: v.optional(v.string()),
      yAxis: v.optional(v.string()),
    })),
    isPublic: v.boolean(),
    category: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const reportId = await ctx.db.insert("customReports", {
      ...args,
      createdBy: identity.subject,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    return reportId;
  },
});

// Update an existing report
export const update = mutation({
  args: {
    reportId: v.id("customReports"),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    dataSource: v.optional(v.string()),
    fields: v.optional(v.array(v.string())),
    filters: v.optional(v.array(v.object({
      field: v.string(),
      operator: v.string(),
      value: v.any(),
    }))),
    groupBy: v.optional(v.string()),
    sortBy: v.optional(v.object({
      field: v.string(),
      direction: v.string(),
    })),
    visualization: v.optional(v.object({
      type: v.string(),
      xAxis: v.optional(v.string()),
      yAxis: v.optional(v.string()),
    })),
    isPublic: v.optional(v.boolean()),
    category: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const { reportId, ...updates } = args;
    const report = await ctx.db.get(reportId);
    
    if (!report) throw new Error("Report not found");
    if (report.createdBy !== identity.subject) {
      throw new Error("Not authorized to update this report");
    }

    await ctx.db.patch(reportId, {
      ...updates,
      updatedAt: Date.now(),
    });

    return reportId;
  },
});

// Delete a report
export const remove = mutation({
  args: { reportId: v.id("customReports") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const report = await ctx.db.get(args.reportId);
    if (!report) throw new Error("Report not found");
    if (report.createdBy !== identity.subject) {
      throw new Error("Not authorized to delete this report");
    }

    // Also delete any scheduled reports
    const scheduledReports = await ctx.db
      .query("scheduledReports")
      .filter((q) => q.eq(q.field("reportId"), args.reportId))
      .collect();

    for (const scheduled of scheduledReports) {
      await ctx.db.delete(scheduled._id);
    }

    await ctx.db.delete(args.reportId);
  },
});

// Get all reports for current user
export const list = query({
  args: {
    includePublic: v.optional(v.boolean()),
    category: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    const allReports = await ctx.db.query("customReports").collect();
    
    let reports = allReports.filter(report => 
      report.createdBy === identity.subject || 
      (args.includePublic && report.isPublic)
    );

    if (args.category) {
      reports = reports.filter(r => r.category === args.category);
    }

    return reports.sort((a, b) => b.updatedAt - a.updatedAt);
  },
});

// Get a specific report
export const get = query({
  args: { reportId: v.id("customReports") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    const report = await ctx.db.get(args.reportId);
    if (!report) return null;

    // Check access
    if (report.createdBy !== identity.subject && !report.isPublic) {
      return null;
    }

    return report;
  },
});

// Get available fields for a data source
export const getAvailableFields = query({
  args: { dataSource: v.string() },
  handler: async (ctx, args) => {
    // Define available fields for each data source
    const fieldDefinitions: Record<string, Array<{
      name: string;
      label: string;
      type: string;
      aggregatable?: boolean;
    }>> = {
      matters: [
        { name: "caseNumber", label: "Case Number", type: "string" },
        { name: "title", label: "Matter Title", type: "string" },
        { name: "type", label: "Matter Type", type: "string" },
        { name: "status", label: "Status", type: "string" },
        { name: "practiceArea", label: "Practice Area", type: "string" },
        { name: "openDate", label: "Open Date", type: "date" },
        { name: "closeDate", label: "Close Date", type: "date" },
        { name: "billingRate", label: "Billing Rate", type: "number", aggregatable: true },
        { name: "priority", label: "Priority", type: "string" },
        { name: "assignedAttorneyId", label: "Assigned Attorney", type: "string" },
      ],
      clients: [
        { name: "name", label: "Client Name", type: "string" },
        { name: "email", label: "Email", type: "string" },
        { name: "phone", label: "Phone", type: "string" },
        { name: "company", label: "Company", type: "string" },
        { name: "intakeDate", label: "Intake Date", type: "date" },
        { name: "conflictCheckStatus", label: "Conflict Check Status", type: "string" },
        { name: "portalAccess", label: "Portal Access", type: "boolean" },
      ],
      timeEntries: [
        { name: "date", label: "Date", type: "date" },
        { name: "duration", label: "Duration (hours)", type: "number", aggregatable: true },
        { name: "description", label: "Description", type: "string" },
        { name: "billableRate", label: "Billable Rate", type: "number", aggregatable: true },
        { name: "billed", label: "Billed", type: "boolean" },
        { name: "attorneyId", label: "Attorney", type: "string" },
      ],
      invoices: [
        { name: "invoiceNumber", label: "Invoice Number", type: "string" },
        { name: "issueDate", label: "Issue Date", type: "date" },
        { name: "dueDate", label: "Due Date", type: "date" },
        { name: "subtotal", label: "Subtotal", type: "number", aggregatable: true },
        { name: "tax", label: "Tax", type: "number", aggregatable: true },
        { name: "total", label: "Total", type: "number", aggregatable: true },
        { name: "status", label: "Status", type: "string" },
        { name: "paidDate", label: "Paid Date", type: "date" },
      ],
      payments: [
        { name: "amount", label: "Amount", type: "number", aggregatable: true },
        { name: "paymentDate", label: "Payment Date", type: "date" },
        { name: "method", label: "Payment Method", type: "string" },
        { name: "reference", label: "Reference", type: "string" },
      ],
      tasks: [
        { name: "title", label: "Task Title", type: "string" },
        { name: "status", label: "Status", type: "string" },
        { name: "priority", label: "Priority", type: "string" },
        { name: "dueDate", label: "Due Date", type: "date" },
        { name: "completedDate", label: "Completed Date", type: "date" },
        { name: "assignedTo", label: "Assigned To", type: "string" },
        { name: "createdDate", label: "Created Date", type: "date" },
      ],
      documents: [
        { name: "fileName", label: "File Name", type: "string" },
        { name: "fileType", label: "File Type", type: "string" },
        { name: "uploadDate", label: "Upload Date", type: "date" },
        { name: "uploadedBy", label: "Uploaded By", type: "string" },
        { name: "documentType", label: "Document Type", type: "string" },
        { name: "tags", label: "Tags", type: "array" },
      ],
    };

    return fieldDefinitions[args.dataSource] || [];
  },
});
