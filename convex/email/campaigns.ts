/**
 * Email Campaign Queries & Mutations
 *
 * Handles creating, managing, and tracking email campaigns.
 * Actions are in campaignsActions.ts (Node.js runtime for Mailjet SDK).
 */

import { mutation, query } from "../_generated/server";
import { v } from "convex/values";
import { requireStaff } from "../auth";

/**
 * Create a new email campaign
 */
export const createCampaign = mutation({
  args: {
    name: v.string(),
    subject: v.optional(v.string()),
    htmlContent: v.optional(v.string()),
    textContent: v.optional(v.string()),
    templateId: v.optional(v.number()),
    templateVariables: v.optional(v.any()),
    scheduledAt: v.optional(v.number()),
    recipientIds: v.array(v.id("campaignRecipients")),
  },
  handler: async (ctx, args) => {
    const auth = await requireStaff(ctx);

    const campaignId = await ctx.db.insert("campaigns", {
      name: args.name,
      subject: args.subject,
      htmlContent: args.htmlContent,
      textContent: args.textContent,
      templateId: args.templateId,
      templateVariables: args.templateVariables,
      scheduledAt: args.scheduledAt,
      status: args.scheduledAt && args.scheduledAt > Date.now() ? "scheduled" : "draft",
      createdBy: auth.identity.subject,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      sentAt: undefined,
      totalRecipients: args.recipientIds.length,
      successfulSends: 0,
      failedSends: 0,
      openCount: 0,
      clickCount: 0,
    });

    for (const recipientId of args.recipientIds) {
      await ctx.db.insert("campaignRecipientLinks", {
        campaignId,
        recipientId,
        status: "pending",
      });
    }

    return campaignId;
  },
});

/**
 * Update campaign status
 */
export const updateCampaignStatus = mutation({
  args: {
    campaignId: v.id("campaigns"),
    status: v.string(),
    successfulSends: v.optional(v.number()),
    failedSends: v.optional(v.number()),
    sentAt: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    await ctx.db.patch(args.campaignId, {
      status: args.status,
      ...(args.successfulSends !== undefined ? { successfulSends: args.successfulSends } : {}),
      ...(args.failedSends !== undefined ? { failedSends: args.failedSends } : {}),
      ...(args.sentAt !== undefined ? { sentAt: args.sentAt } : {}),
      updatedAt: Date.now(),
    });
  },
});

/**
 * List all campaigns
 */
export const listCampaigns = query({
  args: { status: v.optional(v.string()) },
  handler: async (ctx, args) => {
    await requireStaff(ctx);

    let campaigns = await ctx.db.query("campaigns").order("desc").collect();

    if (args.status) {
      campaigns = campaigns.filter((c) => c.status === args.status);
    }

    return campaigns;
  },
});

/**
 * Get campaign details
 */
export const getCampaign = query({
  args: { id: v.id("campaigns") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    return await ctx.db.get(args.id);
  },
});

/**
 * Get campaign recipients
 */
export const getCampaignRecipients = query({
  args: { campaignId: v.id("campaigns") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const links = await ctx.db
      .query("campaignRecipientLinks")
      .withIndex("by_campaign", (q) => q.eq("campaignId", args.campaignId))
      .collect();

    const recipients = [];
    for (const link of links) {
      const recipient = await ctx.db.get(link.recipientId);
      if (recipient) {
        recipients.push({
          ...recipient,
          status: link.status,
          linkId: link._id,
          sentAt: link.sentAt,
        });
      }
    }

    return recipients;
  },
});

/**
 * Add a recipient to the campaign list
 */
export const addRecipient = mutation({
  args: {
    email: v.string(),
    name: v.optional(v.string()),
    variables: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);

    const existing = await ctx.db
      .query("campaignRecipients")
      .withIndex("by_email", (q) => q.eq("email", args.email.toLowerCase()))
      .first();

    if (existing) {
      return existing._id;
    }

    return await ctx.db.insert("campaignRecipients", {
      email: args.email.toLowerCase(),
      name: args.name,
      variables: args.variables,
      createdAt: Date.now(),
    });
  },
});

/**
 * Remove a recipient
 */
export const removeRecipient = mutation({
  args: { id: v.id("campaignRecipients") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const links = await ctx.db
      .query("campaignRecipientLinks")
      .withIndex("by_recipient", (q) => q.eq("recipientId", args.id))
      .collect();

    for (const link of links) {
      await ctx.db.delete(link._id);
    }

    await ctx.db.delete(args.id);
  },
});

/**
 * List all recipients
 */
export const listRecipients = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    return await ctx.db.query("campaignRecipients").order("desc").collect();
  },
});

/**
 * Delete a campaign
 */
export const deleteCampaign = mutation({
  args: { id: v.id("campaigns") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const campaign = await ctx.db.get(args.id);
    if (!campaign) throw new Error("Campaign not found");
    if (campaign.status === "sent") {
      throw new Error("Cannot delete a sent campaign");
    }

    const links = await ctx.db
      .query("campaignRecipientLinks")
      .withIndex("by_campaign", (q) => q.eq("campaignId", args.id))
      .collect();

    for (const link of links) {
      await ctx.db.delete(link._id);
    }

    await ctx.db.delete(args.id);
  },
});

/**
 * Get recipient count
 */
export const getRecipientCount = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const recipients = await ctx.db.query("campaignRecipients").collect();
    return recipients.length;
  },
});
