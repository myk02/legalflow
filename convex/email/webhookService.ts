/**
 * Webhook service — deprecated.
 *
 * All email sending now uses Resend via convex/email/actions.ts.
 * This file is kept as an empty module to avoid breaking imports.
 */

export class WebhookService {
  async sendToZapier(): Promise<{ success: boolean; message: string }> {
    return { success: false, message: "Zapier webhooks are deprecated. Use Resend email actions instead." };
  }

  async sendCaseUpdateToZapier(): Promise<{ success: boolean; message: string }> {
    return { success: false, message: "Zapier webhooks are deprecated. Use Resend email actions instead." };
  }
}

export const webhookService = new WebhookService();
