"use node";

/**
 * Mailjet Email Campaign Service
 *
 * Handles bulk email campaigns, contact management, and campaign tracking.
 * Uses the official node-mailjet SDK for API v3.1.
 * Supports both raw HTML content and Mailjet templates.
 */

import Mailjet from "node-mailjet";
import { mailjetConfig } from "./mailjetConfig";

export type CampaignRecipient = {
  email: string;
  name?: string;
  variables?: Record<string, string | number | boolean>;
};

export type CampaignSendResult = {
  success: boolean;
  messageId?: string;
  error?: string;
};

export type CampaignStats = {
  totalSent: number;
  successful: number;
  failed: number;
  errors: string[];
};

export type MailjetTemplate = {
  ID: number;
  Name: string;
  Subject: string;
  IsStarred: boolean;
  IsTextPartIncluded: boolean;
  Locale: string;
  Preset: string;
  Purposes: string[];
  EditMode: string;
};

class MailjetService {
  private client: Mailjet | null = null;

  private getClient(): Mailjet | null {
    if (this.client) return this.client;
    if (!mailjetConfig.apiKey || !mailjetConfig.secretKey) return null;
    this.client = Mailjet.apiConnect(mailjetConfig.apiKey, mailjetConfig.secretKey);
    return this.client;
  }

  /**
   * List all available templates from Mailjet
   */
  async listTemplates(): Promise<MailjetTemplate[]> {
    const client = this.getClient();
    if (!client) return [];

    try {
      const request = client.get("template", { version: "v3" }).request();
      const result = await request;
      const body = result.body as any;
      return body?.Data || [];
    } catch (error) {
      console.error("Failed to list Mailjet templates:", error);
      return [];
    }
  }

  /**
   * Send a single campaign email using raw HTML
   */
  async sendCampaignEmail(
    to: string,
    subject: string,
    html: string,
    text?: string,
    fromEmail?: string,
    fromName?: string,
    variables?: Record<string, string | number | boolean>
  ): Promise<CampaignSendResult> {
    return this.sendEmail({
      to,
      subject,
      html,
      text,
      fromEmail,
      fromName,
      variables,
    });
  }

  /**
   * Send a single campaign email using a Mailjet template
   */
  async sendTemplateEmail(
    to: string,
    templateId: number,
    variables?: Record<string, string | number | boolean>,
    fromEmail?: string,
    fromName?: string
  ): Promise<CampaignSendResult> {
    return this.sendEmail({
      to,
      templateId,
      variables,
      fromEmail,
      fromName,
    });
  }

  /**
   * Send email - supports both raw HTML and templates
   */
  private async sendEmail(options: {
    to: string;
    subject?: string;
    html?: string;
    text?: string;
    templateId?: number;
    variables?: Record<string, string | number | boolean>;
    fromEmail?: string;
    fromName?: string;
  }): Promise<CampaignSendResult> {
    const client = this.getClient();
    if (!client) {
      return {
        success: false,
        error: "Mailjet not configured. Set MJ_APIKEY_PUBLIC and MJ_APIKEY_PRIVATE.",
      };
    }

    try {
      const message: Record<string, unknown> = {
        From: {
          Email: options.fromEmail || mailjetConfig.fromEmail.split("<")[1]?.replace(">", "") || mailjetConfig.fromEmail,
          Name: options.fromName || mailjetConfig.fromName,
        },
        To: [
          {
            Email: options.to,
            Name: options.to.split("@")[0],
          },
        ],
      };

      if (options.templateId) {
        message.TemplateID = options.templateId;
        message.TemplateLanguage = true;
        message.Variables = options.variables || {};
      } else {
        message.Subject = options.subject || "";
        message.HTMLPart = options.html || "";
        if (options.text) message.TextPart = options.text;
        if (options.variables) message.Variables = options.variables;
      }

      const request = client.post("send", { version: "v3.1" }).request({
        Messages: [message],
      });

      const result = await request;
      const body = result.body as any;
      return {
        success: true,
        messageId: body?.Messages?.[0]?.To?.[0]?.MessageID,
      };
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to send email via Mailjet";
      console.error("Mailjet send error:", error);
      return { success: false, error: message };
    }
  }

  /**
   * Send bulk campaign emails to multiple recipients
   * Supports both raw HTML and template-based sends
   */
  async sendBulkCampaign(
    recipients: CampaignRecipient[],
    options: {
      subject?: string;
      html?: string;
      text?: string;
      templateId?: number;
      fromEmail?: string;
      fromName?: string;
    }
  ): Promise<CampaignStats> {
    const stats: CampaignStats = {
      totalSent: recipients.length,
      successful: 0,
      failed: 0,
      errors: [],
    };

    const batchSize = 50;
    const batches = [];

    for (let i = 0; i < recipients.length; i += batchSize) {
      batches.push(recipients.slice(i, i + batchSize));
    }

    for (const batch of batches) {
      const messages = batch.map((recipient) => {
        const message: Record<string, unknown> = {
          From: {
            Email: options.fromEmail || mailjetConfig.fromEmail.split("<")[1]?.replace(">", "") || mailjetConfig.fromEmail,
            Name: options.fromName || mailjetConfig.fromName,
          },
          To: [
            {
              Email: recipient.email,
              Name: recipient.name || recipient.email.split("@")[0],
            },
          ],
        };

        if (options.templateId) {
          message.TemplateID = options.templateId;
          message.TemplateLanguage = true;
          message.Variables = recipient.variables || {};
        } else {
          message.Subject = options.subject || "";
          message.HTMLPart = options.html || "";
          if (options.text) message.TextPart = options.text;
          if (recipient.variables) message.Variables = recipient.variables;
        }

        return message;
      });

      const client = this.getClient();
      if (!client) {
        stats.failed += batch.length;
        stats.errors.push("Mailjet not configured");
        continue;
      }

      try {
        const request = client.post("send", { version: "v3.1" }).request({
          Messages: messages,
        });

        const result = await request;

        const body = result.body as any;
        const messagesResult = body?.Messages || [];
        for (const msg of messagesResult) {
          if (msg.Status === "success") {
            stats.successful++;
          } else {
            stats.failed++;
            stats.errors.push(msg.Errors?.[0]?.ErrorMessage || "Unknown error");
          }
        }
      } catch (error: unknown) {
        stats.failed += batch.length;
        const message = error instanceof Error ? error.message : "Batch send failed";
        stats.errors.push(message);
        console.error("Mailjet batch send error:", error);
      }
    }

    return stats;
  }

  /**
   * Get campaign statistics from Mailjet
   */
  async getCampaignStats(): Promise<{
    totalSent: number;
    totalDelivered: number;
    totalOpened: number;
    totalClicked: number;
    totalBounced: number;
    totalSpam: number;
  } | null> {
    const client = this.getClient();
    if (!client) return null;

    try {
      const request = client.get("statistics", { version: "v3" }).request();
      const result = await request;
      const body = result.body as any;

      const data = body?.Data?.[0] || {};

      return {
        totalSent: data.DeliveredCount + data.BouncedCount + data.SpamComplaintCount || 0,
        totalDelivered: data.DeliveredCount || 0,
        totalOpened: data.OpenedCount || 0,
        totalClicked: data.ClickedCount || 0,
        totalBounced: data.BouncedCount || 0,
        totalSpam: data.SpamComplaintCount || 0,
      };
    } catch (error) {
      console.error("Failed to get Mailjet stats:", error);
      return null;
    }
  }

  /**
   * Create or update a contact in Mailjet
   */
  async upsertContact(email: string, name?: string, properties?: Record<string, unknown>): Promise<{ success: boolean; contactId?: string }> {
    const client = this.getClient();
    if (!client) return { success: false };

    try {
      const request = client.post("contact", { version: "v3" }).request({
        IsExcludedFromCampaigns: false,
        Name: name || email.split("@")[0],
        Email: email,
        Properties: properties || {},
      });

      const result = await request;
      const body = result.body as any;
      return {
        success: true,
        contactId: body?.Data?.[0]?.ID,
      };
    } catch (error) {
      console.error("Failed to upsert contact:", error);
      return { success: false };
    }
  }

  /**
   * Get contact by email
   */
  async getContact(email: string): Promise<{
    success: boolean;
    contact?: {
      id: string;
      email: string;
      name: string;
      isExcluded: boolean;
    };
  }> {
    const client = this.getClient();
    if (!client) return { success: false };

    try {
      const request = client.get(`contact/${email}`).request();
      const result = await request;
      const body = result.body as any;

      const data = body?.Data?.[0];
      if (!data) return { success: false };

      return {
        success: true,
        contact: {
          id: data.ID,
          email: data.Email,
          name: data.Name,
          isExcluded: data.IsExcludedFromCampaigns,
        },
      };
    } catch (error) {
      return { success: false };
    }
  }

  /**
   * Create a new template in Mailjet
   */
  async createTemplate(name: string, subject: string, purpose?: string): Promise<{ success: boolean; templateId?: number }> {
    const client = this.getClient();
    if (!client) return { success: false };

    try {
      const request = client.post("template", { version: "v3" }).request({
        Name: name,
        Subject: subject,
        Purposes: purpose ? [purpose] : ["transactional"],
        EditMode: "html2",
        IsTextPartIncluded: false,
        Locale: "en_US",
      });

      const result = await request;
      const body = result.body as any;
      return {
        success: true,
        templateId: body?.Data?.[0]?.ID,
      };
    } catch (error) {
      console.error("Failed to create Mailjet template:", error);
      return { success: false };
    }
  }

  /**
   * Update template content in Mailjet
   */
  async updateTemplateContent(templateId: number, htmlContent: string, textContent?: string): Promise<{ success: boolean }> {
    const client = this.getClient();
    if (!client) return { success: false };

    try {
      const request = client.post(`template/${templateId}/detailcontent`, { version: "v3" }).request({
        "Html-part": htmlContent,
        ...(textContent ? { "Text-part": textContent } : {}),
      });

      await request;
      return { success: true };
    } catch (error) {
      console.error("Failed to update Mailjet template content:", error);
      return { success: false };
    }
  }

  /**
   * Get template by ID
   */
  async getTemplate(templateId: number): Promise<{ success: boolean; template?: MailjetTemplate }> {
    const client = this.getClient();
    if (!client) return { success: false };

    try {
      const request = client.get(`template/${templateId}`, { version: "v3" }).request();
      const result = await request;
      const body = result.body as any;

      const data = body?.Data?.[0];
      if (!data) return { success: false };

      return {
        success: true,
        template: data,
      };
    } catch (error) {
      console.error("Failed to get Mailjet template:", error);
      return { success: false };
    }
  }

  /**
   * Sync AI-generated template to Mailjet
   * Creates new template or updates existing one
   */
  async syncAiTemplate(
    templateName: string,
    subject: string,
    htmlContent: string,
    existingTemplateId?: number
  ): Promise<{ success: boolean; templateId?: number }> {
    try {
      let templateId = existingTemplateId;

      if (!templateId) {
        const createResult = await this.createTemplate(templateName, subject);
        if (!createResult.success || !createResult.templateId) {
          return { success: false };
        }
        templateId = createResult.templateId;
      }

      const updateResult = await this.updateTemplateContent(templateId, htmlContent);
      if (!updateResult.success) {
        return { success: false };
      }

      return { success: true, templateId };
    } catch (error) {
      console.error("Failed to sync AI template to Mailjet:", error);
      return { success: false };
    }
  }
}

export const mailjetService = new MailjetService();
