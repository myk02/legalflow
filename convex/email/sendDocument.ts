"use node";

/**
 * Send generated documents via Resend email
 */

import { v } from "convex/values";
import { action } from "../_generated/server";
import { api } from "../_generated/api";
import { emailService } from "./service";
import { emailConfig } from "./config";
import { generatePDFBuffer } from "../lib/pdfGenerator";

export const sendGeneratedDocument = action({
  args: {
    recipientEmail: v.string(),
    recipientName: v.string(),
    documentName: v.string(),
    documentContent: v.string(),
    message: v.optional(v.string()),
    attachPDF: v.optional(v.boolean()),
    matterId: v.optional(v.id("matters")),
    clientId: v.optional(v.id("clients")),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

    try {
      const settings = await ctx.runQuery(api.settings.get);

      const firmName = settings?.firmName || emailConfig.firm.name;
      const firmAddress = settings?.firmAddress || emailConfig.firm.address;
      const firmPhone = settings?.firmPhone || emailConfig.firm.phone;
      const firmEmail = settings?.firmEmail || emailConfig.firm.email;
      const firmWebsite = settings?.firmWebsite || emailConfig.firm.website;

      const emailHtml = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
              line-height: 1.6; color: #1f2937; background-color: #f3f4f6; padding: 20px;
            }
            .email-wrapper {
              max-width: 650px; margin: 0 auto; background: #ffffff;
              border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1);
            }
            .header {
              background: linear-gradient(135deg, #3b82f6 0%, #8b5cf6 50%, #ec4899 100%);
              color: white; padding: 40px 30px; text-align: center;
            }
            .header h1 { font-size: 28px; font-weight: 700; margin: 10px 0 5px; }
            .header .subtitle { font-size: 14px; opacity: 0.9; font-weight: 300; }
            .content { padding: 40px 30px; }
            .greeting { font-size: 20px; font-weight: 600; color: #111827; margin-bottom: 20px; }
            .message-box {
              background: linear-gradient(to right, #eff6ff, #fef3c7);
              border-left: 4px solid #3b82f6; padding: 20px; border-radius: 8px; margin: 25px 0;
            }
            .document-info {
              background: #f9fafb; border: 2px solid #e5e7eb; border-radius: 10px;
              padding: 20px; margin: 25px 0;
            }
            .document-preview {
              background: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px;
              padding: 25px; margin: 25px 0; max-height: 450px; overflow-y: auto;
              font-family: 'Courier New', 'Monaco', monospace; font-size: 13px;
              line-height: 1.8; color: #1f2937; white-space: pre-wrap; word-wrap: break-word;
            }
            .info-note {
              background: #fef3c7; border: 1px solid #fde047; border-radius: 8px;
              padding: 15px; margin: 20px 0; font-size: 13px; color: #854d0e;
            }
            .firm-info {
              background: linear-gradient(to bottom, #f9fafb, #ffffff);
              border-top: 2px solid #e5e7eb; padding: 30px; text-align: center;
            }
            .firm-name { font-size: 18px; font-weight: 700; color: #111827; margin-bottom: 10px; }
            .firm-details { font-size: 13px; color: #6b7280; line-height: 1.8; }
            .firm-details a { color: #3b82f6; text-decoration: none; }
            .footer {
              background: #1f2937; color: #9ca3af; padding: 25px 30px;
              text-align: center; font-size: 12px; line-height: 1.8;
            }
          </style>
        </head>
        <body>
          <div class="email-wrapper">
            <div class="header">
              <h1>Document Delivery</h1>
              <div class="subtitle">${firmName}</div>
            </div>
            <div class="content">
              <div class="greeting">Hello ${args.recipientName},</div>
              ${args.message ? `
                <div class="message-box">
                  <div style="font-weight:600;color:#1e40af;margin-bottom:10px;">Personal Message</div>
                  <div>${args.message}</div>
                </div>
              ` : ""}
              <p style="color:#374151;margin-bottom:20px;">
                We are pleased to deliver your legal document. Please review the content below.
              </p>
              <div class="document-info">
                <div style="font-size:14px;color:#6b7280;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px;font-weight:600;">Document Title</div>
                <div style="font-size:18px;font-weight:600;color:#111827;">${args.documentName}</div>
              </div>
              <div style="font-weight:600;color:#111827;margin-bottom:15px;">Document Content</div>
              <div class="document-preview">${args.documentContent}</div>
              <div class="info-note">
                <strong>${args.attachPDF ? "PDF Attached:" : "Note:"}</strong>
                ${args.attachPDF ? "A PDF version is attached for printing or official purposes." : "This is a preview for reference only."}
              </div>
            </div>
            <div class="firm-info">
              <div class="firm-name">${firmName}</div>
              <div class="firm-details">
                ${firmAddress ? `${firmAddress}<br>` : ""}
                ${firmPhone ? `${firmPhone}<br>` : ""}
                ${firmEmail ? `<a href="mailto:${firmEmail}">${firmEmail}</a><br>` : ""}
                ${firmWebsite ? `<a href="${firmWebsite}" target="_blank">${firmWebsite}</a>` : ""}
              </div>
            </div>
            <div class="footer">
              <div>Sent via Legal Practice Management System</div>
              <div>Generated on ${new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })} at ${new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}</div>
              <div style="margin-top:15px;padding-top:15px;border-top:1px solid #374151;">
                This email and any attachments are confidential and may be legally privileged.
              </div>
            </div>
          </div>
        </body>
        </html>
      `;

      let pdfAttachment = null;
      if (args.attachPDF) {
        try {
          let matterTitle = "";
          let caseNumber = "";
          let clientName = "";

          if (args.matterId) {
            const matter = await ctx.runQuery(api.matters.getById, { id: args.matterId });
            if (matter) {
              matterTitle = matter.title;
              caseNumber = matter.caseNumber || "";
            }
          }

          if (args.clientId) {
            const client = await ctx.runQuery(api.clients.getById, { id: args.clientId });
            if (client) clientName = client.name;
          }

          const pdfBuffer = await generatePDFBuffer({
            documentName: args.documentName,
            content: args.documentContent,
            metadata: {
              clientName: clientName || undefined,
              matterTitle: matterTitle || undefined,
              caseNumber: caseNumber || undefined,
              generatedBy: "AI Document Generator",
              generatedDate: new Date().toLocaleDateString("en-US", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
              }),
            },
          });

          pdfAttachment = {
            filename: `${args.documentName.replace(/[^a-z0-9]/gi, "_")}.pdf`,
            content: pdfBuffer,
            contentType: "application/pdf",
          };
        } catch (pdfError) {
          console.error("Error generating PDF attachment:", pdfError);
        }
      }

      const result = await emailService.sendEmail({
        to: args.recipientEmail,
        subject: `Document: ${args.documentName}`,
        html: emailHtml,
        ...(pdfAttachment
          ? { attachments: [pdfAttachment] }
          : {}),
      });

      if (!result.success) {
        await ctx.runMutation(api.communications.create, {
          clientId: args.clientId,
          matterId: args.matterId,
          type: "email",
          subject: `Document: ${args.documentName}`,
          content: emailHtml,
          sentBy: identity.email || identity.subject || "unknown",
          sentTo: args.recipientEmail,
          automationRuleId: undefined,
        });
        throw new Error(result.message);
      }

      await ctx.runMutation(api.communications.create, {
        clientId: args.clientId,
        matterId: args.matterId,
        type: "email",
        subject: `Document: ${args.documentName}`,
        content: emailHtml,
        sentBy: identity.email || identity.subject || "unknown",
        sentTo: args.recipientEmail,
        automationRuleId: undefined,
      });

      return { success: true, message: "Document sent successfully", emailId: result.emailId };
    } catch (error) {
      console.error("Error sending document:", error);
      throw new Error(
        error instanceof Error ? error.message : "Failed to send document"
      );
    }
  },
});
