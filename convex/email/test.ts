"use node";

import { action } from "../_generated/server";
import { v } from "convex/values";
import { emailService } from "./service";
import { emailConfig } from "./config";

export const sendTestEmail = action({
  args: {
    email: v.string(),
  },
  handler: async (_ctx, args) => {
    const html = `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Test Email</title></head>
      <body style="margin:0;padding:0;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;background-color:#f5f5f5;">
        <table role="presentation" style="width:100%;border-collapse:collapse;">
          <tr><td align="center" style="padding:40px 0;">
            <table role="presentation" style="width:600px;max-width:100%;border-collapse:collapse;background-color:#ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.1);">
              <tr>
                <td style="background:linear-gradient(135deg,#3b82f6 0%,#8b5cf6 100%);padding:40px;text-align:center;">
                  <h1 style="margin:0;color:#ffffff;font-size:28px;font-weight:600;">Test Email</h1>
                  <p style="margin:10px 0 0 0;color:#ffffff;font-size:16px;opacity:0.95;">${emailConfig.firm.name}</p>
                </td>
              </tr>
              <tr>
                <td style="padding:40px;">
                  <p style="margin:0 0 20px 0;font-size:16px;color:#374151;">This is a test email from your LegalFlow application.</p>
                  <p style="margin:0 0 20px 0;color:#374151;">If you received this, your Resend email integration is working correctly.</p>
                  <div style="background-color:#f0fdf4;border:2px solid #059669;border-radius:8px;padding:24px;margin-bottom:30px;">
                    <p style="margin:0;color:#059669;font-weight:600;font-size:15px;">Email sent successfully via Resend</p>
                  </div>
                  <p style="margin:30px 0 0 0;color:#374151;font-size:15px;">Regards,<br><strong>${emailConfig.firm.name}</strong></p>
                </td>
              </tr>
              <tr>
                <td style="background-color:#f9fafb;padding:24px;text-align:center;border-top:1px solid #e5e7eb;">
                  <p style="margin:0;color:#9ca3af;font-size:12px;">Sent via LegalFlow — Resend Integration Test</p>
                </td>
              </tr>
            </table>
          </td></tr>
        </table>
      </body>
      </html>
    `;

    const result = await emailService.sendEmail({
      to: args.email,
      subject: "Test Email from LegalFlow",
      html,
    });

    if (!result.success) {
      throw new Error(result.message);
    }

    return { success: true, message: `Test email sent to ${args.email}`, emailId: result.emailId };
  },
});
