import { mutation, query, internalMutation } from "../_generated/server";
import { v } from "convex/values";
import { api } from "../_generated/api";
import { getAuthUserId, requireStaff } from "../auth";

/**
 * Automation Rules Engine
 * Automatically executes actions based on conditions
 */

// Define automation rule schema
export const automationRuleSchema = {
  name: v.string(),
  description: v.string(),
  enabled: v.boolean(),
  trigger: v.object({
    type: v.union(
      v.literal("deadline_approaching"),
      v.literal("invoice_overdue"),
      v.literal("matter_stalled"),
      v.literal("client_inactive"),
      v.literal("new_lead")
    ),
    conditions: v.any(),
  }),
  actions: v.array(
    v.object({
      type: v.union(
        v.literal("create_task"),
        v.literal("send_email"),
        v.literal("add_tag"),
        v.literal("create_alert"),
        v.literal("assign_to")
      ),
      params: v.any(),
    })
  ),
  lastRun: v.optional(v.number()),
  runCount: v.optional(v.number()),
};

/**
 * Create a new automation rule
 */
export const createRule = mutation({
  args: {
    name: v.string(),
    description: v.string(),
    trigger: v.object({
      type: v.string(),
      conditions: v.any(),
    }),
    actions: v.array(v.any()),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const ruleId = await ctx.db.insert("automationRules", {
      userId: userId!,
      name: args.name,
      description: args.description,
      enabled: true,
      trigger: args.trigger,
      actions: args.actions,
      createdBy: userId!,
      createdDate: Date.now(),
      runCount: 0,
    });

    return ruleId;
  },
});

/**
 * List all automation rules (filtered by user)
 */
export const listRules = query({
  handler: async (ctx) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const rules = await ctx.db.query("automationRules").withIndex("by_user", (q) => q.eq("userId", userId!)).collect();
    return rules;
  },
});

/**
 * Toggle rule enabled/disabled
 */
export const toggleRule = mutation({
  args: {
    ruleId: v.id("automationRules"),
    enabled: v.boolean(),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const rule = await ctx.db.get(args.ruleId);
    if (!rule || rule.userId !== userId) {
      throw new Error("Not authorized to update this rule");
    }
    await ctx.db.patch(args.ruleId, {
      enabled: args.enabled,
    });
  },
});

/**
 * Delete an automation rule
 */
export const deleteRule = mutation({
  args: {
    ruleId: v.id("automationRules"),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const rule = await ctx.db.get(args.ruleId);
    if (!rule || rule.userId !== userId) {
      throw new Error("Not authorized to delete this rule");
    }
    await ctx.db.delete(args.ruleId);
  },
});

/**
 * Main automation engine - runs periodically via cron
 * This function checks all enabled rules and executes them
 */
export const runAutomationEngine = internalMutation({
  handler: async (ctx) => {

    const rules = await ctx.db
      .query("automationRules")
      .filter((q) => q.eq(q.field("enabled"), true))
      .collect();


    let totalExecutions = 0;

    for (const rule of rules) {
      try {

        const shouldExecute = await checkRuleConditions(ctx, rule);

        if (shouldExecute.execute) {

          for (const action of rule.actions) {
            await executeAction(ctx, action, shouldExecute.context);
          }

          // Update rule stats
          await ctx.db.patch(rule._id, {
            lastRun: Date.now(),
            runCount: (rule.runCount || 0) + 1,
          });

          totalExecutions++;

          // Log execution
          await ctx.db.insert("automationLogs", {
            ruleId: rule._id,
            ruleName: rule.name,
            executedAt: Date.now(),
            result: "success",
            context: shouldExecute.context,
          });
        }
      } catch (error) {
        console.error(`❌ Error executing rule ${rule.name}:`, error);

        // Log error
        await ctx.db.insert("automationLogs", {
          ruleId: rule._id,
          ruleName: rule.name,
          executedAt: Date.now(),
          result: "error",
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    }

    return { executedRules: totalExecutions };
  },
});

/**
 * Check if rule conditions are met
 */
async function checkRuleConditions(
  ctx: any,
  rule: any
): Promise<{ execute: boolean; context?: any }> {
  const now = Date.now();

  switch (rule.trigger.type) {
    case "deadline_approaching": {
      // Find deadlines approaching within X days
      const daysThreshold = rule.trigger.conditions?.days || 7;
      const deadlineThreshold = now + daysThreshold * 24 * 60 * 60 * 1000;

      const tasks = await ctx.db.query("tasks").collect();
      const approachingTasks = tasks.filter(
        (t: any) =>
          t.status !== "Completed" &&
          new Date(t.dueDate).getTime() > now &&
          new Date(t.dueDate).getTime() < deadlineThreshold
      );

      if (approachingTasks.length > 0) {
        return {
          execute: true,
          context: { tasks: approachingTasks, daysThreshold },
        };
      }
      break;
    }

    case "invoice_overdue": {
      const daysOverdue = rule.trigger.conditions?.days || 7;
      const overdueThreshold = now - daysOverdue * 24 * 60 * 60 * 1000;

      const invoices = await ctx.db.query("invoices").collect();
      const overdueInvoices = invoices.filter(
        (i: any) =>
          (i.status === "sent" || i.status === "overdue") &&
          new Date(i.dueDate).getTime() < overdueThreshold
      );

      if (overdueInvoices.length > 0) {
        return {
          execute: true,
          context: { invoices: overdueInvoices, daysOverdue },
        };
      }
      break;
    }

    case "matter_stalled": {
      const daysSinceActivity = rule.trigger.conditions?.days || 14;
      const activityThreshold = now - daysSinceActivity * 24 * 60 * 60 * 1000;

      const matters = await ctx.db.query("matters").collect();
      const timeEntries = await ctx.db.query("timeEntries").collect();

      const stalledMatters = matters.filter((m: any) => {
        if (m.status === "closed" || m.status === "Closed") return false;

        const recentActivity = timeEntries.find(
          (t: any) =>
            t.matterId === m._id && new Date(t.date).getTime() > activityThreshold
        );

        return !recentActivity;
      });

      if (stalledMatters.length > 0) {
        return {
          execute: true,
          context: { matters: stalledMatters, daysSinceActivity },
        };
      }
      break;
    }

    case "client_inactive": {
      const daysSinceContact = rule.trigger.conditions?.days || 30;
      const contactThreshold = now - daysSinceContact * 24 * 60 * 60 * 1000;

      const clients = await ctx.db.query("clients").collect();
      const activities = await ctx.db
        .query("activityLogs")
        .order("desc")
        .take(5000);

      const inactiveClients = clients.filter((c: any) => {
        const lastContact = activities.find(
          (a: any) =>
            a.entityId === c._id &&
            a.entityType === "client" &&
            a.timestamp > contactThreshold
        );

        return !lastContact;
      });

      if (inactiveClients.length > 0) {
        return {
          execute: true,
          context: { clients: inactiveClients, daysSinceContact },
        };
      }
      break;
    }

    case "new_lead": {
      const leads = await ctx.db.query("leads").collect();
      const newLeads = leads.filter((l: any) => l.status === "new");

      if (newLeads.length > 0) {
        return {
          execute: true,
          context: { leads: newLeads },
        };
      }
      break;
    }
  }

  return { execute: false };
}

/**
 * Execute an automation action
 */
async function executeAction(ctx: any, action: any, context: any) {

  switch (action.type) {
    case "create_task": {
      if (context.tasks) {
        for (const task of context.tasks.slice(0, 5)) {
          const matter = await ctx.db.get(task.matterId);
          if (matter) {
            await ctx.db.insert("tasks", {
              userId: matter.userId,
              matterId: task.matterId,
              title: action.params?.title || `Review: ${task.title}`,
              description:
                action.params?.description ||
                `Auto-reminder: Task "${task.title}" is due soon`,
              status: "In Progress",
              priority: "High",
              dueDate: task.dueDate - 2 * 24 * 60 * 60 * 1000,
              createdBy: "automation",
              createdDate: Date.now(),
            });
          }
        }
      }

      if (context.matters) {
        for (const matter of context.matters.slice(0, 5)) {
          await ctx.db.insert("tasks", {
            userId: matter.userId,
            matterId: matter._id,
            title: action.params?.title || `Review Stalled Matter: ${matter.title}`,
            description:
              action.params?.description ||
              `This matter has had no activity for ${context.daysSinceActivity} days`,
            status: "In Progress",
            priority: "High",
            dueDate: Date.now() + 24 * 60 * 60 * 1000,
            createdBy: "automation",
            createdDate: Date.now(),
          });
        }
      }
      break;
    }

    case "send_email": {
      const recipients: string[] = [];

      if (context.invoices) {
        for (const invoice of context.invoices.slice(0, 5)) {
          if (invoice.clientEmail) {
            recipients.push(invoice.clientEmail);
          }
        }
      }

      if (context.clients) {
        for (const client of context.clients.slice(0, 5)) {
          if (client.email) {
            recipients.push(client.email);
          }
        }
      }

      if (context.leads) {
        for (const lead of context.leads.slice(0, 5)) {
          if (lead.email) {
            recipients.push(lead.email);
          }
        }
      }

      for (const to of [...new Set(recipients)]) {
        try {
          await ctx.runAction(api.email.actions.sendEmail, {
            to,
            subject: action.params?.subject || "Notification from LegalFlow",
            html: action.params?.message || `<p>You have a new notification from LegalFlow regarding your matter.</p>`,
          });
        } catch (err) {
          console.error(`📧 Failed to send email to ${to}:`, err);
        }
      }
      break;
    }

    case "add_tag":
    case "create_alert":
    case "assign_to":
      break;
  }
}

/**
 * Get automation logs
 */
export const getAutomationLogs = query({
  args: {
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    const limit = args.limit || 50;

    const rules = await ctx.db
      .query("automationRules")
      .withIndex("by_user", (q) => q.eq("userId", userId!))
      .collect();
    const ruleIds = new Set(rules.map((r) => r._id));

    const logs = await ctx.db
      .query("automationLogs")
      .order("desc")
      .take(limit * 2);

    return logs.filter((log) => ruleIds.has(log.ruleId)).slice(0, limit);
  },
});

/**
 * Get preset automation templates
 */
export const getPresetRules = query({
  handler: async (ctx) => {
    return [
      {
        id: "deadline-reminder",
        name: "Deadline Reminder Tasks",
        description: "Auto-create reminder tasks 2 days before deadlines",
        trigger: {
          type: "deadline_approaching",
          conditions: { days: 7 },
        },
        actions: [
          {
            type: "create_task",
            params: {
              title: "Review upcoming deadline",
              description: "Auto-generated reminder",
            },
          },
        ],
      },
      {
        id: "overdue-invoice",
        name: "Overdue Invoice Follow-up",
        description: "Send reminder emails for invoices overdue 7+ days",
        trigger: {
          type: "invoice_overdue",
          conditions: { days: 7 },
        },
        actions: [
          {
            type: "send_email",
            params: {
              subject: "Payment Reminder",
              template: "invoice_reminder",
            },
          },
          {
            type: "create_alert",
            params: { severity: "medium" },
          },
        ],
      },
      {
        id: "stalled-matter",
        name: "Stalled Matter Review",
        description: "Flag matters with no activity for 14+ days",
        trigger: {
          type: "matter_stalled",
          conditions: { days: 14 },
        },
        actions: [
          {
            type: "create_task",
            params: {
              title: "Review stalled matter",
              priority: "High",
            },
          },
          {
            type: "add_tag",
            params: { tag: "needs-review" },
          },
        ],
      },
      {
        id: "inactive-client",
        name: "Client Re-engagement",
        description: "Alert for clients with no contact in 30+ days",
        trigger: {
          type: "client_inactive",
          conditions: { days: 30 },
        },
        actions: [
          {
            type: "create_alert",
            params: {
              message: "Client needs follow-up",
              severity: "low",
            },
          },
        ],
      },
      {
        id: "new-lead-assign",
        name: "Auto-assign New Leads",
        description: "Automatically assign new leads to available attorney",
        trigger: {
          type: "new_lead",
          conditions: {},
        },
        actions: [
          {
            type: "assign_to",
            params: { strategy: "round-robin" },
          },
        ],
      },
    ];
  },
});

/**
 * Create rule from preset
 */
export const createRuleFromPreset = mutation({
  args: {
    presetId: v.string(),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const presets = [
      {
        id: "deadline-reminder",
        name: "Deadline Reminder Tasks",
        description: "Auto-create reminder tasks 2 days before deadlines",
        trigger: {
          type: "deadline_approaching",
          conditions: { days: 7 },
        },
        actions: [
          {
            type: "create_task",
            params: {
              title: "Review upcoming deadline",
              description: "Auto-generated reminder",
            },
          },
        ],
      },
      // Add other presets...
    ];

    const preset = presets.find((p) => p.id === args.presetId);
    if (!preset) {
      throw new Error("Preset not found");
    }
    
    const userId = await getAuthUserId(ctx);

    return await ctx.db.insert("automationRules", {
      userId: userId!,
      name: preset.name,
      description: preset.description,
      enabled: true,
      trigger: preset.trigger,
      actions: preset.actions,
      createdBy: userId!,
      createdDate: Date.now(),
      runCount: 0,
    });
  },
});
