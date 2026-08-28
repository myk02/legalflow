/**
 * E-Signature Reminder Cron
 *
 * Sends automatic reminder emails for signature requests that have been
 * sitting in "sent" or "viewed" status for a few days. Reminders are
 * throttled to at most one per 3 days per request.
 */

import { internalMutation, internalQuery } from "./_generated/server";
import { internal } from "./_generated/api";

const REMINDER_INTERVAL_MS = 3 * 24 * 60 * 60 * 1000; // 3 days
const signatureWorkflows =
  internal["email/signatureWorkflows" as keyof typeof internal] as any;

export const getSignatureRequestsNeedingReminders = internalQuery({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const requests = await ctx.db
      .query("signatureRequests")
      .filter((q) =>
        q.or(
          q.eq(q.field("status"), "sent"),
          q.eq(q.field("status"), "viewed"),
        ),
      )
      .collect();

    return requests.filter((r) => {
      // Skip if no expiration and the request was created ages ago
      if (r.expiresAt && r.expiresAt < now) return false;
      // Throttle: skip if we sent a reminder within the last 3 days
      if (r.reminderSentAt && now - r.reminderSentAt < REMINDER_INTERVAL_MS) {
        return false;
      }
      // Skip if the request is very fresh (give the recipient a day)
      if (now - r.sentAt < 24 * 60 * 60 * 1000) return false;
      return true;
    });
  },
});

export const sendSignatureReminders = internalMutation({
  args: {},
  handler: async (ctx): Promise<{ sent: number; skipped: number }> => {
    const requests = await ctx.runQuery(
      internal.esignatureReminders.getSignatureRequestsNeedingReminders,
    );

    let sent = 0;
    let skipped = 0;

    for (const r of requests) {
      try {
        await ctx.scheduler.runAfter(
          0,
          signatureWorkflows.sendSignatureReminderEmail,
          { requestId: r._id },
        );
        sent++;
      } catch (e) {
        console.warn(
          `[esign-reminder] failed to schedule reminder for ${r._id}`,
          e,
        );
        skipped++;
      }
    }

    return { sent, skipped };
  },
});
