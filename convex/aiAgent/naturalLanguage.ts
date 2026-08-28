import { action } from "../_generated/server";
import { v } from "convex/values";
import { api } from "../_generated/api";

/**
 * Natural Language Query Parser
 * Parses user queries and executes appropriate actions
 */

interface QueryIntent {
  type: "filter" | "metric" | "list" | "create" | "navigate" | "analyze" | "error";
  entity?: "clients" | "matters" | "tasks" | "invoices" | "documents" | "calendar";
  action?: string;
  filters?: Record<string, any>;
  metric?: string;
  data?: Record<string, any>;
}

function fmtDate(ms: number): string {
  try {
    return new Date(ms).toLocaleDateString(undefined, { month: "short", day: "numeric" });
  } catch {
    return "";
  }
}

function fmtDateTime(ms: number): string {
  try {
    return new Date(ms).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

/**
 * Parse natural language query into structured intent
 */
export const parseQuery = action({
  args: {
    query: v.string(),
  },
  handler: async (ctx, { query }): Promise<any> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const normalizedQuery = query.toLowerCase().trim();
    
    // Simple pattern matching (can be enhanced with OpenAI later)
    const intent = detectIntent(normalizedQuery);
    
    // Execute based on intent
    switch (intent.type) {
      case "filter":
        return await executeFilter(ctx, intent);
      
      case "metric":
        return await executeMetric(ctx, intent);
      
      case "list":
        return await executeList(ctx, intent);
      
      case "navigate":
        return executeNavigate(intent);
      
      default:
        return {
          type: "error",
          message: "I'm not sure how to help with that. Try asking about clients, matters, or tasks.",
          suggestions: [
            "Show me overdue matters",
            "What's my revenue this month?",
            "List at-risk clients",
            "Show today's appointments"
          ]
        };
    }
  },
});

/**
 * Detect intent from query using pattern matching
 */
function detectIntent(query: string): QueryIntent {
  const has = (...words: string[]) => words.some((w) => query.includes(w));

  // Filter patterns (checked first so "overdue invoices" isn't eaten by metrics)
  if (has("overdue")) {
    if (has("invoice")) return { type: "filter", entity: "invoices", filters: { overdue: true } };
    if (has("task")) return { type: "filter", entity: "tasks", filters: { overdue: true } };
    return { type: "filter", entity: "matters", filters: { overdue: true } };
  }

  if (has("at risk", "at-risk", "inactive") && !has("matter", "case")) {
    return { type: "filter", entity: "clients", filters: { atRisk: true } };
  }

  if (has("stalled")) {
    return { type: "filter", entity: "matters", filters: { stalled: true } };
  }

  // Calendar patterns — work with or without a leading verb
  if (has("today") && has("appointment", "calendar", "court", "hearing", "meeting")) {
    return { type: "filter", entity: "calendar", filters: { today: true } };
  }
  if (has("this week") && has("appointment", "calendar", "court", "hearing", "meeting")) {
    return { type: "filter", entity: "calendar", filters: { thisWeek: true } };
  }

  // Metric patterns — also work without leading question words
  if (has("revenue")) return { type: "metric", metric: "revenue" };
  if (has("collection rate")) return { type: "metric", metric: "collectionRate" };
  if (has("billable hours", "hours")) return { type: "metric", metric: "billableHours" };
  if (has("outstanding", "unpaid")) return { type: "metric", metric: "outstanding" };

  // Navigate patterns
  if (has("go to", "open")) {
    if (has("client")) return { type: "navigate", entity: "clients" };
    if (has("matter", "case")) return { type: "navigate", entity: "matters" };
    if (has("calendar")) return { type: "navigate", entity: "calendar" };
    if (has("document")) return { type: "navigate", entity: "documents" };
  }

  // Generic lists
  const wantsList = has("show", "find", "list", "all");
  if ((wantsList || has("how many")) && has("client")) return { type: "list", entity: "clients" };
  if ((wantsList || has("how many")) && has("matter", "case")) return { type: "list", entity: "matters" };
  if ((wantsList || has("how many")) && has("task")) return { type: "list", entity: "tasks" };
  if (wantsList && has("invoice", "bill")) return { type: "list", entity: "invoices" };
  if (wantsList && has("document")) return { type: "list", entity: "documents" };

  // Calendar fallback for bare "today"/"this week"
  if (has("today")) return { type: "filter", entity: "calendar", filters: { today: true } };
  if (has("this week")) return { type: "filter", entity: "calendar", filters: { thisWeek: true } };

  return { type: "error" }; // Unknown
}

/**
 * Execute filter queries
 */
async function executeFilter(ctx: any, intent: QueryIntent) {
  switch (intent.entity) {
    case "matters": {
      const matters = await ctx.runQuery(api.matters.getAll);
      let filtered = matters;
      
      if (intent.filters?.overdue) {
        const tasks = await ctx.runQuery(api.tasks.list);
        const mattersWithOverdueTasks = new Set(
          tasks
            .filter((t: any) => t.status !== "Completed" && new Date(t.dueDate).getTime() < Date.now())
            .map((t: any) => t.matterId)
        );
        filtered = matters.filter((m: any) => mattersWithOverdueTasks.has(m._id));
      }
      
      if (intent.filters?.stalled) {
        const timeEntries = await ctx.runQuery(api.timeEntries.list);
        const oneWeekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
        const activeMatters = new Set(
          timeEntries
            .filter((t: any) => new Date(t.date).getTime() > oneWeekAgo)
            .map((t: any) => t.matterId)
        );
        filtered = matters.filter((m: any) => 
          (m.status !== "closed" && m.status !== "Closed") && !activeMatters.has(m._id)
        );
      }
      
      return {
        type: "list",
        entity: "matters",
        title: intent.filters?.overdue ? "Overdue Matters" : 
               intent.filters?.stalled ? "Stalled Matters" : "Matters",
        items: filtered.slice(0, 10).map((m: any) => ({
          id: m._id,
          title: m.title || m.caseNumber || "Untitled matter",
          subtitle: [m.type, m.practiceArea].filter(Boolean).join(" · "),
          status: m.status,
        })),
        count: filtered.length,
        action: {
          label: "View All Matters",
          link: "/matters"
        }
      };
    }
    
    case "clients": {
      const clients = await ctx.runQuery(api.clients.list);
      
      let filtered = clients;
      
      if (intent.filters?.atRisk) {
        const [matters, activities] = await Promise.all([
          ctx.runQuery(api.matters.getAll),
          ctx.runQuery(api.activityLogs.getRecentActivities, {
            limit: 500,
            timeRange: 30 * 24 * 60 * 60 * 1000
          })
        ]);
        
        const activeClientIds = new Set(
          activities.filter((a: any) => a.entityType === "client").map((a: any) => a.entityId)
        );
        const clientsWithOpenMatter = new Set(
          matters
            .filter((m: any) => m.status !== "closed" && m.status !== "Closed")
            .map((m: any) => m.clientId)
        );
        
        filtered = clients.filter((c: any) =>
          clientsWithOpenMatter.has(c._id) && !activeClientIds.has(c._id)
        );
      }
      
      return {
        type: "list",
        entity: "clients",
        title: intent.filters?.atRisk ? "At-Risk Clients" : "Clients",
        items: filtered.slice(0, 10).map((c: any) => ({
          id: c._id,
          title: c.name || [c.firstName, c.lastName].filter(Boolean).join(" ") || "Unnamed client",
          subtitle: [c.company, c.email].filter(Boolean).join(" · "),
          status: c.status,
        })),
        count: filtered.length,
        action: {
          label: "View All Clients",
          link: "/clients"
        }
      };
    }
    
    case "tasks": {
      const tasks = await ctx.runQuery(api.tasks.list);
      let filtered = tasks;
      
      if (intent.filters?.overdue) {
        filtered = tasks.filter((t: any) => 
          t.status !== "Completed" && new Date(t.dueDate).getTime() < Date.now()
        );
      }
      
      return {
        type: "list",
        entity: "tasks",
        title: intent.filters?.overdue ? "Overdue Tasks" : "Tasks",
        items: filtered.slice(0, 10).map((t: any) => ({
          id: t._id,
          title: t.title || "Untitled task",
          subtitle: t.dueDate ? `Due ${fmtDate(new Date(t.dueDate).getTime())}` : undefined,
          status: t.status,
        })),
        count: filtered.length,
        action: {
          label: "View All Tasks",
          link: "/matters?tab=tasks"
        }
      };
    }
    
    case "invoices": {
      const invoices = await ctx.runQuery(api.invoices.list);
      let filtered = invoices;
      
      if (intent.filters?.overdue) {
        filtered = invoices.filter((i: any) => i.status === "overdue");
      }
      
      return {
        type: "list",
        entity: "invoices",
        title: intent.filters?.overdue ? "Overdue Invoices" : "Invoices",
        items: filtered.slice(0, 10).map((i: any) => ({
          id: i._id,
          title: i.invoiceNumber || "Invoice",
          subtitle:
            typeof i.total === "number"
              ? `$${i.total.toLocaleString()}${i.dueDate ? ` · due ${fmtDate(i.dueDate)}` : ""}`
              : undefined,
          status: i.status,
        })),
        count: filtered.length,
        action: {
          label: "View All Invoices",
          link: "/billing"
        }
      };
    }
    
    case "calendar": {
      const appointments = await ctx.runQuery(api.appointments.list);
      let filtered = appointments;
      
      if (intent.filters?.today) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        
        filtered = appointments.filter((a: any) => {
          const start = new Date(a.start);
          return start >= today && start < tomorrow;
        });
      }
      
      if (intent.filters?.thisWeek) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const nextWeek = new Date(today);
        nextWeek.setDate(nextWeek.getDate() + 7);
        
        filtered = appointments.filter((a: any) => {
          const start = new Date(a.start);
          return start >= today && start < nextWeek;
        });
      }
      
      return {
        type: "list",
        entity: "calendar",
        title: intent.filters?.today ? "Today's Appointments" :
               intent.filters?.thisWeek ? "This Week's Appointments" : "Appointments",
        items: filtered.slice(0, 10).map((a: any) => ({
          id: a._id,
          title: a.title || "Appointment",
          subtitle: [
            fmtDateTime(a.start),
            ...(a.location ? [a.location] : []),
          ].filter(Boolean).join(" · "),
          status: a.type,
        })),
        count: filtered.length,
        action: {
          label: "View Calendar",
          link: "/calendar"
        }
      };
    }
    
    default:
      return {
        type: "error",
        message: "I couldn't find what you're looking for."
      };
  }
}

/**
 * Execute metric queries
 */
async function executeMetric(ctx: any, intent: QueryIntent) {
  const scanData = await ctx.runQuery(api.aiAgent.comprehensiveScan.scan);
  
  switch (intent.metric) {
    case "revenue":
      return {
        type: "metric",
        title: "Revenue This Month",
        value: `$${scanData.modules.billing.revenueThisMonth?.toLocaleString() || 0}`,
        change: scanData.modules.billing.hoursThisMonth > scanData.modules.billing.hoursLastMonth ? "up" : "down",
        description: `${scanData.modules.billing.hoursThisMonth}h billable this month`,
        action: {
          label: "View Billing",
          link: "/billing"
        }
      };
    
    case "billableHours":
      return {
        type: "metric",
        title: "Billable Hours This Month",
        value: `${scanData.modules.billing.hoursThisMonth}h`,
        change: scanData.modules.billing.hoursThisMonth > scanData.modules.billing.hoursLastMonth ? "up" : "down",
        description: `Last month: ${scanData.modules.billing.hoursLastMonth}h`,
        action: {
          label: "View Time Entries",
          link: "/billing"
        }
      };
    
    case "outstanding":
      return {
        type: "metric",
        title: "Outstanding Revenue",
        value: `$${scanData.modules.billing.outstanding?.toLocaleString() || 0}`,
        description: `${scanData.modules.billing.unpaidInvoices} unpaid invoices`,
        action: {
          label: "View Invoices",
          link: "/billing"
        }
      };
    
    case "collectionRate":
      return {
        type: "metric",
        title: "Collection Rate",
        value: `${scanData.modules.billing.collectionRate}%`,
        description: scanData.modules.billing.collectionRate >= 80 ? "Excellent!" : "Needs improvement",
        action: {
          label: "View Billing",
          link: "/billing"
        }
      };
    
    default:
      return {
        type: "error",
        message: "I couldn't find that metric."
      };
  }
}

/**
 * Execute list queries
 */
async function executeList(ctx: any, intent: QueryIntent) {
  return executeFilter(ctx, { ...intent, type: "filter" });
}

/**
 * Execute navigate commands
 */
function executeNavigate(intent: QueryIntent) {
  const routes: Record<string, string> = {
    clients: "/clients",
    matters: "/matters",
    calendar: "/calendar",
    documents: "/documents",
    billing: "/billing",
    tasks: "/matters?tab=tasks"
  };
  
  return {
    type: "navigate",
    title: `Opening ${intent.entity}...`,
    link: routes[intent.entity || "matters"]
  };
}
