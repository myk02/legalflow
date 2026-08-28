"use node";

/**
 * Mailjet Template Sync
 *
 * Syncs AI-generated email templates to Mailjet dashboard.
 * Allows previewing and editing templates in Mailjet, then using TemplateID for sends.
 */

import { action } from "../_generated/server";
import { v } from "convex/values";
import { api } from "../_generated/api";
import { mailjetService } from "./mailjetService";

const TEMPLATE_NAMES: Record<string, string> = {
  appointment_confirmation: "AI - Appointment Confirmation",
  appointment_reminder: "AI - Appointment Reminder",
  appointment_cancellation: "AI - Appointment Cancellation",
  invoice_created: "AI - Invoice Created",
  invoice_overdue: "AI - Invoice Overdue",
  payment_receipt: "AI - Payment Receipt",
  task_upcoming: "AI - Task Upcoming",
  task_overdue: "AI - Task Overdue",
  case_update: "AI - Case Update",
  client_welcome: "AI - Client Welcome",
  weekly_digest: "AI - Weekly Digest",
};

export const syncTemplateToMailjet = action({
  args: {
    templateType: v.union(
      v.literal("appointment_confirmation"),
      v.literal("appointment_reminder"),
      v.literal("appointment_cancellation"),
      v.literal("invoice_created"),
      v.literal("invoice_overdue"),
      v.literal("payment_receipt"),
      v.literal("task_upcoming"),
      v.literal("task_overdue"),
      v.literal("case_update"),
      v.literal("client_welcome"),
      v.literal("weekly_digest")
    ),
    subject: v.string(),
    html: v.string(),
    existingTemplateId: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    await ctx.runQuery(api.auth.requireStaffInternal);
    const templateName = TEMPLATE_NAMES[args.templateType] || `AI - ${args.templateType}`;

    const result = await mailjetService.syncAiTemplate(
      templateName,
      args.subject,
      args.html,
      args.existingTemplateId
    );

    return result;
  },
});

export const syncAllTemplates = action({
  args: {
    templates: v.array(v.object({
      templateType: v.string(),
      subject: v.string(),
      html: v.string(),
      existingTemplateId: v.optional(v.number()),
    })),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    await ctx.runQuery(api.auth.requireStaffInternal);
    const results: { templateType: string; success: boolean; templateId?: number }[] = [];

    for (const template of args.templates) {
      const templateName = TEMPLATE_NAMES[template.templateType] || `AI - ${template.templateType}`;

      const result = await mailjetService.syncAiTemplate(
        templateName,
        template.subject,
        template.html,
        template.existingTemplateId
      );

      results.push({
        templateType: template.templateType,
        success: result.success,
        templateId: result.templateId,
      });
    }

    return { results };
  },
});

export const listMailjetTemplates = action({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    await ctx.runQuery(api.auth.requireStaffInternal);
    const templates = await mailjetService.listTemplates();
    return { templates };
  },
});

export const getMailjetTemplate = action({
  args: {
    templateId: v.number(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    await ctx.runQuery(api.auth.requireStaffInternal);
    const result = await mailjetService.getTemplate(args.templateId);
    return result;
  },
});

export const updateMailjetTemplateContent = action({
  args: {
    templateId: v.number(),
    htmlContent: v.string(),
    textContent: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    await ctx.runQuery(api.auth.requireStaffInternal);
    const result = await mailjetService.updateTemplateContent(
      args.templateId,
      args.htmlContent,
      args.textContent
    );
    return result;
  },
});
