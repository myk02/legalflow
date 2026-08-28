/**
 * Automated Email Workflows for Lead Management
 * All emails sent via Resend
 */

import { action, internalAction } from "../_generated/server";
import { v } from "convex/values";
import { api, internal } from "../_generated/api";
import { leadEmailTemplates } from "./leadTemplates";
import { emailConfig } from "./config";

const emailActions = internal["email/actions" as keyof typeof internal] as any;

/**
 * Send welcome email when a new lead is created
 */
export const sendWelcomeEmail = action({
  args: { leadId: v.id("leads") },
  handler: async (ctx, args) => {
    const lead = await ctx.runQuery(api.intake.getLead, { id: args.leadId });
    if (!lead || !lead.email) return;

    const template = leadEmailTemplates.welcome;
    const html = template.html(lead.name ?? "", lead.practiceArea);

    try {
      await ctx.runAction(emailActions.sendEmail, {
        to: lead.email,
        subject: template.subject,
        html,
      });
    } catch (error) {
      console.error("Failed to send welcome email:", error);
    }
  },
});

/**
 * Scheduled: Follow-up for leads in "contacted" stage for 24h+
 */
export const sendFollowUpEmails = internalAction({
  args: {},
  handler: async (ctx) => {
    const leads = await ctx.runQuery(internal.intake.listAllLeads, {});
    if (!leads) return;

    const now = Date.now();
    const oneDayAgo = now - 24 * 60 * 60 * 1000;

    const leadsNeedingFollowUp = leads.filter(
      (lead: any) =>
        lead.status === "contacted" &&
        lead.createdAt < oneDayAgo &&
        lead.email &&
        !lead.lastEmailSent
    );

    for (const lead of leadsNeedingFollowUp) {
      const template = leadEmailTemplates.followUp24h;
      const html = template.html(lead.name ?? "");

      try {
        await ctx.runAction(emailActions.sendEmail, {
          to: lead.email,
          subject: template.subject,
          html,
        });

        await ctx.runMutation(api.intake.update, {
          id: lead._id,
          lastEmailSent: now,
        });

      } catch (error) {
        console.error("Failed to send follow-up email:", error);
      }
    }
  },
});

/**
 * Scheduled: Reminder for leads with no response for 72h+
 */
export const sendReminderEmails = internalAction({
  args: {},
  handler: async (ctx) => {
    const leads = await ctx.runQuery(internal.intake.listAllLeads, {});
    if (!leads) return;

    const now = Date.now();
    const threeDaysAgo = now - 72 * 60 * 60 * 1000;

    const leadsNeedingReminder = leads.filter(
      (lead: any) =>
        (lead.status === "new" || lead.status === "contacted") &&
        lead.createdAt < threeDaysAgo &&
        lead.email &&
        (!lead.lastEmailSent || lead.lastEmailSent < threeDaysAgo)
    );

    for (const lead of leadsNeedingReminder) {
      const template = leadEmailTemplates.reminder72h;
      const html = template.html(lead.name ?? "");

      try {
        await ctx.runAction(emailActions.sendEmail, {
          to: lead.email,
          subject: template.subject,
          html,
        });

        await ctx.runMutation(api.intake.update, {
          id: lead._id,
          lastEmailSent: now,
        });

      } catch (error) {
        console.error("Failed to send reminder email:", error);
      }
    }
  },
});

/**
 * Manual: Send proposal email to qualified lead
 */
export const sendProposalEmail = action({
  args: { leadId: v.id("leads") },
  handler: async (ctx, args) => {
    const lead = await ctx.runQuery(api.intake.getLead, { id: args.leadId });
    if (!lead || !lead.email) return;

    const template = leadEmailTemplates.proposal;
    const html = template.html(lead.name ?? "", lead.practiceArea);

    try {
      await ctx.runAction(emailActions.sendEmail, {
        to: lead.email,
        subject: template.subject,
        html,
      });

      await ctx.runMutation(api.intake.update, {
        id: lead._id,
        lastEmailSent: Date.now(),
      });

    } catch (error) {
      console.error("Failed to send proposal email:", error);
    }
  },
});

/**
 * Send status update email when lead status changes
 */
export const sendStatusUpdateEmail = action({
  args: { leadId: v.id("leads"), newStatus: v.string() },
  handler: async (ctx, args) => {
    const lead = await ctx.runQuery(api.intake.getLead, { id: args.leadId });
    if (!lead || !lead.email) return;

    const template = leadEmailTemplates.statusUpdate;
    const html = template.html(lead.name ?? "", args.newStatus);

    try {
      await ctx.runAction(emailActions.sendEmail, {
        to: lead.email,
        subject: template.subject,
        html,
      });

    } catch (error) {
      console.error("Failed to send status update email:", error);
    }
  },
});
