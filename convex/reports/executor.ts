import { v } from "convex/values";
import { query, internalQuery } from "../_generated/server";
import { Doc } from "../_generated/dataModel";

// Execute a custom report and return results
export const execute = query({
  args: { reportId: v.id("customReports") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const report = await ctx.db.get(args.reportId);
    if (!report) throw new Error("Report not found");

    // Check access
    if (report.createdBy !== identity.subject && !report.isPublic) {
      throw new Error("Not authorized to run this report");
    }

    // Fetch data based on data source
    let data: any[] = [];

    switch (report.dataSource) {
      case "matters":
        data = await ctx.db.query("matters").withIndex("by_user", (q) => q.eq("userId", identity.subject)).collect();
        break;
      case "clients":
        data = await ctx.db.query("clients").withIndex("by_user", (q) => q.eq("userId", identity.subject)).collect();
        break;
      case "timeEntries":
        data = await ctx.db.query("timeEntries").withIndex("by_user", (q) => q.eq("userId", identity.subject)).collect();
        break;
      case "invoices":
        data = await ctx.db.query("invoices").withIndex("by_user", (q) => q.eq("userId", identity.subject)).collect();
        break;
      case "payments":
        data = await ctx.db.query("payments").withIndex("by_user", (q) => q.eq("userId", identity.subject)).collect();
        break;
      case "tasks":
        data = await ctx.db.query("tasks").withIndex("by_user", (q) => q.eq("userId", identity.subject)).collect();
        break;
      case "documents":
        data = await ctx.db.query("documents").withIndex("by_user", (q) => q.eq("userId", identity.subject)).collect();
        break;
      default:
        throw new Error("Invalid data source");
    }

    // Apply filters
    data = applyFilters(data, report.filters);

    // Select only requested fields
    data = data.map(item => {
      const filtered: any = { _id: item._id };
      report.fields.forEach(field => {
        if (field in item) {
          filtered[field] = item[field];
        }
      });
      return filtered;
    });

    // Group by if specified
    if (report.groupBy) {
      data = groupData(data, report.groupBy);
    }

    // Sort data
    data = sortData(data, report.sortBy.field ?? "", report.sortBy.direction ?? "asc");

    return {
      report,
      data,
      rowCount: data.length,
      executedAt: Date.now(),
    };
  },
});

// Collect report rows for a scheduled send (no auth context in cron runs)
export const collectForSchedule = internalQuery({
  args: { scheduledReportId: v.id("scheduledReports") },
  handler: async (ctx, args) => {
    const scheduled = await ctx.db.get(args.scheduledReportId);
    if (!scheduled) throw new Error("Schedule not found");
    const report = await ctx.db.get(scheduled.reportId);
    if (!report) throw new Error("Report not found");

    const owner = (report as any).createdBy as string;
    let data: any[] = [];

    switch ((report as any).dataSource) {
      case "matters":
        data = await ctx.db.query("matters").filter((q) => q.eq(q.field("userId"), owner)).collect();
        break;
      case "clients":
        data = await ctx.db.query("clients").filter((q) => q.eq(q.field("userId"), owner)).collect();
        break;
      case "timeEntries":
        data = await ctx.db.query("timeEntries").filter((q) => q.eq(q.field("userId"), owner)).collect();
        break;
      case "invoices":
        data = await ctx.db.query("invoices").filter((q) => q.eq(q.field("userId"), owner)).collect();
        break;
      case "payments":
        data = await ctx.db.query("payments").filter((q) => q.eq(q.field("userId"), owner)).collect();
        break;
      case "tasks":
        data = await ctx.db.query("tasks").filter((q) => q.eq(q.field("userId"), owner)).collect();
        break;
      case "documents":
        data = await ctx.db.query("documents").filter((q) => q.eq(q.field("userId"), owner)).collect();
        break;
      default:
        throw new Error("Invalid data source");
    }

    data = applyFilters(data, (report as any).filters);

    const fields: string[] = (report as any).fields ?? [];
    const rows = data.map((item) => {
      const filtered: Record<string, unknown> = { _id: item._id };
      for (const field of fields) {
        if (field in item) filtered[field] = item[field];
      }
      return filtered;
    });

    return {
      reportName: (report as any).name as string,
      fields,
      rows,
      recipients: scheduled.recipients,
      format: scheduled.format,
    };
  },
});

// Execute a report with custom date range
export const executeWithDateRange = query({
  args: {
    reportId: v.id("customReports"),
    startDate: v.number(),
    endDate: v.number(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const report = await ctx.db.get(args.reportId);
    if (!report) throw new Error("Report not found");

    // Check access
    if (report.createdBy !== identity.subject && !report.isPublic) {
      throw new Error("Not authorized to run this report");
    }

    // Add date range filter
    const filters = [
      ...report.filters,
      { field: "date", operator: ">=", value: args.startDate },
      { field: "date", operator: "<=", value: args.endDate },
    ];

    // Fetch and filter data (similar to execute)
    let data: any[] = [];

    switch (report.dataSource) {
      case "matters":
        data = await ctx.db.query("matters").filter((q) => q.eq(q.field("userId"), identity.subject)).collect();
        break;
      case "clients":
        data = await ctx.db.query("clients").filter((q) => q.eq(q.field("userId"), identity.subject)).collect();
        break;
      case "timeEntries":
        data = await ctx.db.query("timeEntries").filter((q) => q.eq(q.field("userId"), identity.subject)).collect();
        break;
      case "invoices":
        data = await ctx.db.query("invoices").filter((q) => q.eq(q.field("userId"), identity.subject)).collect();
        break;
      case "payments":
        data = await ctx.db.query("payments").filter((q) => q.eq(q.field("userId"), identity.subject)).collect();
        break;
      case "tasks":
        data = await ctx.db.query("tasks").filter((q) => q.eq(q.field("userId"), identity.subject)).collect();
        break;
      case "documents":
        data = await ctx.db.query("documents").filter((q) => q.eq(q.field("userId"), identity.subject)).collect();
        break;
    }

    data = applyFilters(data, filters);
    data = data.map(item => {
      const filtered: any = { _id: item._id };
      report.fields.forEach(field => {
        if (field in item) {
          filtered[field] = item[field];
        }
      });
      return filtered;
    });

    if (report.groupBy) {
      data = groupData(data, report.groupBy);
    }

    data = sortData(data, report.sortBy.field ?? "", report.sortBy.direction ?? "asc");

    return {
      report,
      data,
      rowCount: data.length,
      executedAt: Date.now(),
      dateRange: { startDate: args.startDate, endDate: args.endDate },
    };
  },
});

function applyFilters(data: any[], filters: any[]): any[] {
  return data.filter(item => {
    return filters.every(filter => {
      const value = item[filter.field];

      switch (filter.operator) {
        case "equals":
        case "=":
          return value === filter.value;
        case "not_equals":
        case "!=":
          return value !== filter.value;
        case "greater_than":
        case ">":
          return value > filter.value;
        case "less_than":
        case "<":
          return value < filter.value;
        case "greater_than_or_equal":
        case ">=":
          return value >= filter.value;
        case "less_than_or_equal":
        case "<=":
          return value <= filter.value;
        case "contains":
          return typeof value === "string" && value.toLowerCase().includes(filter.value.toLowerCase());
        case "starts_with":
          return typeof value === "string" && value.toLowerCase().startsWith(filter.value.toLowerCase());
        case "ends_with":
          return typeof value === "string" && value.toLowerCase().endsWith(filter.value.toLowerCase());
        case "in":
          return Array.isArray(filter.value) && filter.value.includes(value);
        case "not_in":
          return Array.isArray(filter.value) && !filter.value.includes(value);
        default:
          return true;
      }
    });
  });
}

function groupData(data: any[], groupByField: string): any[] {
  const grouped = data.reduce((acc, item) => {
    const key = item[groupByField] || "Unknown";
    if (!acc[key]) {
      acc[key] = [];
    }
    acc[key].push(item);
    return acc;
  }, {} as Record<string, any[]>);

  // Transform to array format
  return (Object.entries(grouped) as [string, any[]][]).map(([key, items]) => ({
    [groupByField]: key,
    count: items.length,
    items,
  }));
}

function sortData(data: any[], field: string, direction: string): any[] {
  return [...data].sort((a, b) => {
    const aVal = a[field];
    const bVal = b[field];

    if (aVal === undefined || aVal === null) return 1;
    if (bVal === undefined || bVal === null) return -1;

    let comparison = 0;
    if (typeof aVal === "string") {
      comparison = aVal.localeCompare(bVal);
    } else if (typeof aVal === "number") {
      comparison = aVal - bVal;
    } else {
      comparison = String(aVal).localeCompare(String(bVal));
    }

    return direction === "desc" ? -comparison : comparison;
  });
}
