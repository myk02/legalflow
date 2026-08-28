"use node";

/**
 * Email Service — Resend as primary provider
 *
 * All outbound emails go through Resend. The service wraps the Resend SDK
 * with firm branding, logging, and error handling.
 */

import { Resend } from "resend";
import { emailConfig } from "./config";

export type SendEmailOptions = {
  to: string;
  subject: string;
  html: string;
  text?: string;
  attachments?: Array<{
    filename: string;
    content: Buffer | string;
    contentType?: string;
  }>;
  replyTo?: string;
  scheduledAt?: string;
};

export type SendEmailResult = {
  success: boolean;
  message: string;
  emailId?: string;
};

class EmailService {
  private resend: Resend | null = null;

  private getClient(): Resend | null {
    if (this.resend) return this.resend;
    if (!emailConfig.resend.apiKey) return null;
    this.resend = new Resend(emailConfig.resend.apiKey);
    return this.resend;
  }

  async sendEmail(options: SendEmailOptions): Promise<SendEmailResult> {
    const client = this.getClient();
    if (!client) {
      return {
        success: false,
        message:
          "RESEND_API_KEY is not configured. Set it in your Convex dashboard environment variables.",
      };
    }

    try {
      const attachments = options.attachments?.map((a) => ({
        filename: a.filename,
        content: a.content,
        ...(a.contentType ? { contentType: a.contentType } : {}),
      }));

      const { data, error } = await client.emails.send({
        from: emailConfig.from.email,
        to: [options.to],
        subject: options.subject,
        html: options.html,
        text: options.text,
        replyTo: options.replyTo || emailConfig.replyTo,
        attachments: attachments?.length ? attachments : undefined,
        ...(options.scheduledAt ? { scheduledAt: options.scheduledAt } : {}),
      });

      if (error) {
        console.error("Resend error:", error);
        return { success: false, message: error.message };
      }

      return {
        success: true,
        message: "Email sent successfully",
        emailId: data?.id,
      };
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Failed to send email";
      console.error("Failed to send email:", error);
      return { success: false, message };
    }
  }

  async sendBatch(
    emails: Array<{
      to: string;
      subject: string;
      html: string;
      text?: string;
    }>
  ): Promise<SendEmailResult[]> {
    const client = this.getClient();
    if (!client) {
      return emails.map(() => ({
        success: false,
        message: "RESEND_API_KEY is not configured.",
      }));
    }

    const results: SendEmailResult[] = [];
    for (const email of emails) {
      const result = await this.sendEmail(email);
      results.push(result);
    }
    return results;
  }
}

export const emailService = new EmailService();
