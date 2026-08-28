"use node";

/**
 * Email Campaign Actions
 *
 * Node.js runtime actions for sending campaigns via Mailjet SDK.
 */

import { action } from "../_generated/server";
import { v } from "convex/values";
import { api } from "../_generated/api";
import { mailjetService } from "./mailjetService";

/**
 * List available Mailjet templates
 */
export const listTemplates = action({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    return await mailjetService.listTemplates();
  },
});

/**
 * Send a campaign immediately
 */
export const sendCampaign = action({
  args: { campaignId: v.id("campaigns") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    await ctx.runQuery(api.auth.requireStaffInternal);

    const campaign = await ctx.runQuery(api.email.campaigns.getCampaign, { id: args.campaignId });
    if (!campaign) throw new Error("Campaign not found");

    if (campaign.status === "sent") {
      throw new Error("Campaign already sent");
    }

    const recipientLinks = await ctx.runQuery(api.email.campaigns.getCampaignRecipients, { campaignId: args.campaignId });

    if (recipientLinks.length === 0) {
      throw new Error("No recipients for this campaign");
    }

    const recipientDetails = recipientLinks.map((r: { email: string; name?: string; variables?: Record<string, unknown> }) => ({
      email: r.email,
      name: r.name,
      variables: {
        ...(campaign.templateVariables || {}),
        ...(r.variables || {}),
      },
    }));

    if (recipientDetails.length === 0) {
      throw new Error("No valid recipients found");
    }

    await ctx.runMutation(api.email.campaigns.updateCampaignStatus, {
      campaignId: args.campaignId,
      status: "sending",
    });

    const stats = await mailjetService.sendBulkCampaign(
      recipientDetails,
      {
        subject: campaign.subject || "",
        html: campaign.htmlContent || "",
        text: campaign.textContent || undefined,
        templateId: campaign.templateId,
      }
    );

    await ctx.runMutation(api.email.campaigns.updateCampaignStatus, {
      campaignId: args.campaignId,
      status: stats.successful > 0 ? "sent" : "failed",
      successfulSends: stats.successful,
      failedSends: stats.failed,
      sentAt: Date.now(),
    });

    return {
      success: true,
      stats,
    };
  },
});

/**
 * Get Mailjet overall statistics
 */
export const getMailjetStats = action({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    return await mailjetService.getCampaignStats();
  },
});

/**
 * Send a test campaign email
 */
export const sendTestEmail = action({
  args: {
    campaignId: v.id("campaigns"),
    testEmail: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    await ctx.runQuery(api.auth.requireStaffInternal);
    if (args.testEmail.length > 320 || !args.testEmail.includes("@")) {
      throw new Error("Invalid email address");
    }
    const campaign = await ctx.runQuery(api.email.campaigns.getCampaign, { id: args.campaignId });
    if (!campaign) throw new Error("Campaign not found");

    let result;

    if (campaign.templateId) {
      result = await mailjetService.sendTemplateEmail(
        args.testEmail,
        campaign.templateId,
        campaign.templateVariables || {}
      );
    } else {
      result = await mailjetService.sendCampaignEmail(
        args.testEmail,
        `[TEST] ${campaign.subject || "Campaign"}`,
        campaign.htmlContent || "",
        campaign.textContent || undefined
      );
    }

    if (!result.success) {
      throw new Error(result.error);
    }

    return { success: true, messageId: result.messageId };
  },
});
