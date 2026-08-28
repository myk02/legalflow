"use node";

/**
 * E-Signature Email Workflows
 *
 * Sends signature request, reminder, and completion emails using the
 * firm-branded templates. Also generates a PDF completion certificate
 * for every signed document.
 */

import { v } from "convex/values";
import { internalAction } from "../_generated/server";
import { internal } from "../_generated/api";
import { emailService } from "./service";
import { emailConfig } from "./config";
import {
  createSignatureRequestEmail,
  createSignatureReminderEmail,
  createSignatureCompletedEmail,
} from "./templates/SignatureTemplates";
import { generateCertificatePDF } from "../lib/certificateGenerator";

const APP_URL = emailConfig.appUrl;

function getDisplayName(user: { name?: string } | null | undefined, fallback: string) {
  return user?.name || fallback;
}

export const sendSignatureRequestEmail = internalAction({
  args: {
    requestId: v.id("signatureRequests"),
  },
  handler: async (ctx, args) => {
    const workflow = await ctx.runQuery(internal.esignatureInternal.getWorkflowEmailContext, {
      requestId: args.requestId,
    });
    if (!workflow) {
      console.warn(
        `[esign] sendSignatureRequestEmail: request ${args.requestId} not found`,
      );
      return { success: false, message: "Request not found" };
    }

    const { request, firmName: settingsFirmName, firmEmail: settingsFirmEmail, matterTitle } = workflow;
    const firmName = settingsFirmName || emailConfig.firm.name;
    const senderEmail = settingsFirmEmail || emailConfig.firm.email;
    const senderName = getDisplayName({ name: workflow.ownerName }, firmName);

    if (!request.accessToken) {
      return { success: false, message: "Request missing access token" };
    }
    if (!request.expiresAt) {
      return { success: false, message: "Request missing expiration" };
    }

    const signingUrl = `${APP_URL}/sign/${request.accessToken}`;

    const html = createSignatureRequestEmail({
      recipientName: request.recipientName,
      documentName: request.documentName,
      senderName,
      senderFirm: firmName,
      senderEmail,
      signingUrl,
      expiresAt: request.expiresAt,
      message: request.message,
      matterTitle,
    });

    const text = `${senderName} from ${firmName} has requested your signature on: ${request.documentName}\n\nSign here: ${signingUrl}\n\nThis link expires on ${new Date(request.expiresAt).toLocaleDateString()}.`;

    const result = await emailService.sendEmail({
      to: request.recipientEmail,
      subject: `Signature requested: ${request.documentName}`,
      html,
      text,
      replyTo: senderEmail,
    });

    if (result.success) {
      try {
        await ctx.runMutation(internal.esignatureInternal.recordEmailSent, {
          requestId: args.requestId,
          emailId: result.emailId,
        });
      } catch (e) {
        console.warn("[esign] could not record email sent event", e);
      }
    }

    return result;
  },
});

export const sendSignatureReminderEmail = internalAction({
  args: {
    requestId: v.id("signatureRequests"),
  },
  handler: async (ctx, args) => {
    const workflow = await ctx.runQuery(internal.esignatureInternal.getWorkflowEmailContext, {
      requestId: args.requestId,
    });
    if (!workflow) {
      return { success: false, message: "Request not found" };
    }

    const { request } = workflow;
    if (request.status === "signed" || request.status === "declined" || request.status === "expired") {
      return { success: false, message: "Request is no longer pending" };
    }
    if (!request.accessToken || !request.expiresAt) {
      return { success: false, message: "Request missing token or expiration" };
    }

    const firmName = workflow.firmName || emailConfig.firm.name;
    const senderName = getDisplayName({ name: workflow.ownerName }, firmName);
    const signingUrl = `${APP_URL}/sign/${request.accessToken}`;
    const daysRemaining = Math.max(
      0,
      Math.ceil((request.expiresAt - Date.now()) / (1000 * 60 * 60 * 24)),
    );

    const html = createSignatureReminderEmail({
      recipientName: request.recipientName,
      documentName: request.documentName,
      senderName,
      senderFirm: firmName,
      signingUrl,
      expiresAt: request.expiresAt,
      daysRemaining,
    });

    const result = await emailService.sendEmail({
      to: request.recipientEmail,
      subject: `Reminder: Please sign ${request.documentName}`,
      html,
    });

    if (result.success) {
      try {
        await ctx.runMutation(internal.esignatureInternal.recordReminderSent, {
          requestId: args.requestId,
        });
      } catch (e) {
        console.warn("[esign] could not record reminder event", e);
      }
    }

    return result;
  },
});

export const sendSignatureCompletedEmail = internalAction({
  args: {
    requestId: v.id("signatureRequests"),
  },
  handler: async (ctx, args) => {
    const workflow = await ctx.runQuery(internal.esignatureInternal.getWorkflowEmailContext, {
      requestId: args.requestId,
    });
    if (!workflow?.request.signedAt) {
      return { success: false, message: "Request not signed yet" };
    }

    const { request } = workflow;
    const firmName = workflow.firmName || emailConfig.firm.name;
    const ownerName = getDisplayName({ name: workflow.ownerName }, firmName);
    const ownerEmail = workflow.ownerEmail || workflow.firmEmail || emailConfig.firm.email;

    let certificateBuffer: Buffer | undefined;
    try {
      certificateBuffer = await generateCertificatePDF({
        documentName: request.documentName,
        signerName: request.recipientName,
        signerEmail: request.recipientEmail,
        signedAt: request.signedAt!,
        signedIp: request.signedIp,
        signedUserAgent: request.signedUserAgent,
        viewedAt: request.viewedAt,
        viewedIp: request.viewedIp,
        viewedUserAgent: request.viewedUserAgent,
        sentAt: request.sentAt,
        expiresAt: request.expiresAt,
        documentHash: request.signedDocumentHash ?? request.documentHash,
        consentCapturedAt: request.consentCapturedAt,
        auditTrail: request.auditTrail || [],
        firmName,
        matterTitle: workflow.matterTitle,
        requestId: request._id,
      });
    } catch (e) {
      console.error("[esign] failed to generate completion certificate", e);
    }

    const html = createSignatureCompletedEmail({
      recipientName: ownerName,
      documentName: request.documentName,
      signerName: request.recipientName,
      signerEmail: request.recipientEmail,
      signedAt: request.signedAt!,
      matterTitle: workflow.matterTitle,
    });

    if (!ownerEmail) {
      return { success: false, message: "No owner email on file" };
    }

    const attachments = certificateBuffer
      ? [
          {
            filename: `Certificate-${request.documentName.replace(/[^a-z0-9]/gi, "_")}.pdf`,
            content: certificateBuffer,
            contentType: "application/pdf",
          },
        ]
      : undefined;

    const result = await emailService.sendEmail({
      to: ownerEmail,
      subject: `Document signed: ${request.documentName}`,
      html,
      attachments,
    });

    return result;
  },
});
