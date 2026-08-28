import { v } from "convex/values";
import { mutation, query } from "../_generated/server";

// Pre-built report templates organized by category
const REPORT_TEMPLATES = [
  // Financial Reports
  {
    name: "Revenue by Matter",
    description: "Total revenue generated per matter",
    category: "Financial",
    dataSource: "invoices",
    fields: ["invoiceNumber", "total", "status", "issueDate"],
    filters: [],
    groupBy: "matterId",
    sortBy: { field: "total", direction: "desc" },
    visualization: { type: "bar", xAxis: "matterId", yAxis: "total" },
  },
  {
    name: "Revenue by Practice Area",
    description: "Revenue breakdown by practice area",
    category: "Financial",
    dataSource: "matters",
    fields: ["practiceArea", "billingRate"],
    filters: [],
    groupBy: "practiceArea",
    sortBy: { field: "billingRate", direction: "desc" },
    visualization: { type: "pie", xAxis: "practiceArea", yAxis: "billingRate" },
  },
  {
    name: "Outstanding Invoices",
    description: "All unpaid and overdue invoices",
    category: "Financial",
    dataSource: "invoices",
    fields: ["invoiceNumber", "total", "dueDate", "status"],
    filters: [
      { field: "status", operator: "in", value: ["sent", "overdue"] },
    ],
    groupBy: undefined,
    sortBy: { field: "dueDate", direction: "asc" },
    visualization: { type: "table" },
  },
  {
    name: "Collections Report",
    description: "Payment collection analysis",
    category: "Financial",
    dataSource: "payments",
    fields: ["amount", "paymentDate", "method"],
    filters: [],
    groupBy: "method",
    sortBy: { field: "amount", direction: "desc" },
    visualization: { type: "bar", xAxis: "method", yAxis: "amount" },
  },

  // Matter Reports
  {
    name: "Active Matters Summary",
    description: "Overview of all active matters",
    category: "Matters",
    dataSource: "matters",
    fields: ["caseNumber", "title", "status", "practiceArea", "openDate"],
    filters: [
      { field: "status", operator: "not_equals", value: "closed" },
    ],
    groupBy: undefined,
    sortBy: { field: "openDate", direction: "desc" },
    visualization: { type: "table" },
  },
  {
    name: "Matters by Status",
    description: "Matter distribution by status",
    category: "Matters",
    dataSource: "matters",
    fields: ["status", "title"],
    filters: [],
    groupBy: "status",
    sortBy: { field: "count", direction: "desc" },
    visualization: { type: "pie", xAxis: "status", yAxis: "count" },
  },
  {
    name: "Matters by Practice Area",
    description: "Matter count by practice area",
    category: "Matters",
    dataSource: "matters",
    fields: ["practiceArea", "status"],
    filters: [],
    groupBy: "practiceArea",
    sortBy: { field: "count", direction: "desc" },
    visualization: { type: "bar", xAxis: "practiceArea", yAxis: "count" },
  },
  {
    name: "New Matters This Month",
    description: "Recently opened matters",
    category: "Matters",
    dataSource: "matters",
    fields: ["caseNumber", "title", "openDate", "practiceArea"],
    filters: [
      { field: "openDate", operator: ">=", value: Date.now() - 30 * 24 * 60 * 60 * 1000 },
    ],
    groupBy: undefined,
    sortBy: { field: "openDate", direction: "desc" },
    visualization: { type: "table" },
  },

  // Time & Billing Reports
  {
    name: "Billable Hours by Attorney",
    description: "Hours logged per attorney",
    category: "Time & Billing",
    dataSource: "timeEntries",
    fields: ["attorneyId", "duration", "date"],
    filters: [{ field: "billed", operator: "equals", value: false }],
    groupBy: "attorneyId",
    sortBy: { field: "duration", direction: "desc" },
    visualization: { type: "bar", xAxis: "attorneyId", yAxis: "duration" },
  },
  {
    name: "Billable vs Non-Billable Time",
    description: "Time entry breakdown by billable status",
    category: "Time & Billing",
    dataSource: "timeEntries",
    fields: ["duration", "billed", "date"],
    filters: [],
    groupBy: "billed",
    sortBy: { field: "duration", direction: "desc" },
    visualization: { type: "pie", xAxis: "billed", yAxis: "duration" },
  },
  {
    name: "Time Entry Detail",
    description: "Detailed time entry log",
    category: "Time & Billing",
    dataSource: "timeEntries",
    fields: ["date", "duration", "description", "billableRate", "attorneyId"],
    filters: [],
    groupBy: undefined,
    sortBy: { field: "date", direction: "desc" },
    visualization: { type: "table" },
  },

  // Client Reports
  {
    name: "Client List",
    description: "All clients with contact information",
    category: "Clients",
    dataSource: "clients",
    fields: ["name", "email", "phone", "company", "intakeDate"],
    filters: [],
    groupBy: undefined,
    sortBy: { field: "name", direction: "asc" },
    visualization: { type: "table" },
  },
  {
    name: "New Clients This Period",
    description: "Recently added clients",
    category: "Clients",
    dataSource: "clients",
    fields: ["name", "email", "intakeDate"],
    filters: [
      { field: "intakeDate", operator: ">=", value: Date.now() - 90 * 24 * 60 * 60 * 1000 },
    ],
    groupBy: undefined,
    sortBy: { field: "intakeDate", direction: "desc" },
    visualization: { type: "table" },
  },

  // Productivity Reports
  {
    name: "Task Completion Rate",
    description: "Task completion statistics",
    category: "Productivity",
    dataSource: "tasks",
    fields: ["status", "title", "completedDate"],
    filters: [],
    groupBy: "status",
    sortBy: { field: "count", direction: "desc" },
    visualization: { type: "pie", xAxis: "status", yAxis: "count" },
  },
  {
    name: "Document Activity",
    description: "Document upload and activity report",
    category: "Productivity",
    dataSource: "documents",
    fields: ["fileName", "uploadDate", "uploadedBy", "documentType"],
    filters: [],
    groupBy: "uploadedBy",
    sortBy: { field: "uploadDate", direction: "desc" },
    visualization: { type: "table" },
  },
];

// Get all available report templates
export const getTemplates = query({
  args: { category: v.optional(v.string()) },
  handler: async (ctx, args) => {
    let templates = REPORT_TEMPLATES;
    
    if (args.category) {
      templates = templates.filter(t => t.category === args.category);
    }
    
    return templates;
  },
});

// Get unique categories
export const getCategories = query({
  handler: async () => {
    const categories = [...new Set(REPORT_TEMPLATES.map(t => t.category))];
    return categories.sort();
  },
});

// Create a report from a template
export const createFromTemplate = mutation({
  args: {
    templateName: v.string(),
    customName: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const template = REPORT_TEMPLATES.find(t => t.name === args.templateName);
    if (!template) throw new Error("Template not found");

    const reportId = await ctx.db.insert("customReports", {
      name: args.customName || template.name,
      description: template.description,
      dataSource: template.dataSource,
      fields: template.fields,
      filters: template.filters,
      groupBy: template.groupBy,
      sortBy: template.sortBy,
      visualization: template.visualization,
      isPublic: false,
      category: template.category,
      createdBy: identity.subject,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    return reportId;
  },
});
