"use node";

/**
 * Team Invitation Emails
 *
 * Sends branded invitation emails with the accept link
 * (`/invite/<token>`). Scheduled fire-and-forget from team.inviteMember,
 * team.bulkInvite and team.resendInvitation so a Resend outage never
 * blocks the invite row from being created.
 */

import { v } from "convex/values";
import { internalAction } from "../_generated/server";
import { internal } from "../_generated/api";
import { emailService } from "./service";
import { emailConfig } from "./config";

const APP_URL = emailConfig.appUrl;

export const sendTeamInviteEmail = internalAction({
  args: {
    invitationId: v.id("teamInvitations"),
    email: v.string(),
    role: v.string(),
    invitedByName: v.optional(v.string()),
    firmName: v.optional(v.string()),
    token: v.string(),
    expiresAt: v.number(),
  },
  handler: async (ctx, args) => {
    const firmName = args.firmName || emailConfig.firm.name;
    const inviteUrl = `${APP_URL}/invite/${args.token}`;
    const inviter = args.invitedByName || "Your team";

    const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;background-color:#f5f5f5;">
  <table role="presentation" style="width:100%;border-collapse:collapse;">
    <tr><td align="center" style="padding:40px 0;">
      <table role="presentation" style="width:560px;max-width:100%;border-collapse:collapse;background-color:#ffffff;border-radius:12px;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
        <tr>
          <td style="background:linear-gradient(135deg,#0f766e 0%,#115e59 100%);padding:32px;text-align:center;border-radius:12px 12px 0 0;">
            <h1 style="margin:0;color:#ffffff;font-size:24px;font-weight:600;">You're invited to ${firmName}</h1>
            <p style="margin:8px 0 0;color:#ccfbf1;font-size:15px;">on LegalFlow — practice management for your legal team</p>
          </td>
        </tr>
        <tr>
          <td style="padding:36px 40px;">
            <p style="margin:0 0 16px;font-size:16px;color:#374151;">Hello,</p>
            <p style="margin:0 0 16px;font-size:15px;color:#374151;line-height:1.6;">
              <strong>${inviter}</strong> has invited you to join <strong>${firmName}</strong> on LegalFlow as a
              <strong style="text-transform:capitalize;">${args.role}</strong>.
              You'll collaborate on matters, clients, billing and documents in one workspace.
            </p>
            <div style="text-align:center;margin:28px 0;">
              <a href="${inviteUrl}"
                 style="display:inline-block;background:#0f766e;color:#ffffff;text-decoration:none;padding:14px 36px;border-radius:8px;font-weight:600;font-size:16px;">
                Accept invitation
              </a>
            </div>
            <p style="margin:0 0 8px;font-size:13px;color:#6b7280;">Or paste this link into your browser:</p>
            <p style="margin:0 0 20px;font-size:13px;word-break:break-all;"><a href="${inviteUrl}" style="color:#0f766e;">${inviteUrl}</a></p>
            <p style="margin:0;font-size:13px;color:#6b7280;">
              Important: sign in with <strong>${args.email}</strong> — invitations only work for the exact address they were sent to.
              This invitation expires on ${new Date(args.expiresAt).toLocaleDateString()}.
            </p>
          </td>
        </tr>
        <tr>
          <td style="padding:20px 40px 30px;border-top:1px solid #e5e7eb;">
            <p style="margin:0;color:#9ca3af;font-size:12px;">
              If you weren't expecting this invitation you can safely ignore it.
            </p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`.trim();

    const text = `${inviter} has invited you to join ${firmName} on LegalFlow as ${args.role}.\n\nAccept here: ${inviteUrl}\n\nSign in with ${args.email}. Expires ${new Date(args.expiresAt).toLocaleDateString()}.`;

    const result = await emailService.sendEmail({
      to: args.email,
      subject: `${inviter} invited you to ${firmName} on LegalFlow`,
      html,
      text,
      replyTo: emailConfig.replyTo,
    });

    // Record delivery outcome in the audit trail of the invitation row.
    try {
      await ctx.runMutation(internal.team.recordInvitationEmailResult, {
        invitationId: args.invitationId,
        delivered: result.success === true,
      });
    } catch (e) {
      console.warn("[team-invite] could not record email result", e);
    }

    return result;
  },
});
