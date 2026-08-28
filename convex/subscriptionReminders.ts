/**
 * Renewal reminders for one-time (non-auto-renewing) subscription payments.
 *
 * M-PESA payments can never auto-renew, and card payments are also one-time
 * when no Paystack plan codes are configured. Without a nudge these users
 * silently lapse when their paid period ends.
 */
import { internalAction } from "./_generated/server";
import { api, internal } from "./_generated/api";
import { isValidPlanCode } from "./lib/paystackLogic";

const DAY_MS = 24 * 60 * 60 * 1000;

export const sendRenewalReminders = internalAction({
  args: {},
  handler: async (ctx) => {
    const allUsers = await ctx.runQuery(internal.users.listAllUsers);
    const now = Date.now();

    // Card payments auto-renew only when both Paystack plan codes exist.
    const cardsAutoRenew =
      isValidPlanCode(process.env.PAYSTACK_MONTHLY_PLAN_CODE) &&
      isValidPlanCode(process.env.PAYSTACK_YEARLY_PLAN_CODE);

    for (const user of allUsers) {
      if (user.subscriptionStatus !== "active") continue;
      if (!user.clerkId || !user.email) continue;

      const end = user.subscriptionEndDate;
      if (!end || end <= now) continue;

      const daysRemaining = Math.ceil((end - now) / DAY_MS);
      // Send at T-3 and on expiry day.
      if (daysRemaining !== 3 && daysRemaining !== 0) continue;

      const latest = await ctx.runQuery(internal.paystackInternal.getLatestPaymentByClerkId, {
        clerkId: user.clerkId,
      });
      if (!latest) continue;

      const isOneTime = latest.channel === "mobile_money" || !cardsAutoRenew;
      if (!isOneTime) continue;

      const endDateStr = new Date(end).toLocaleDateString();
      const subscribeUrl = `${process.env.APP_URL || "http://localhost:8080"}/subscribe`;
      const subject =
        daysRemaining === 0
          ? "Your LegalFlow Pro access ends today — renew to keep access"
          : `Your LegalFlow Pro plan ends in ${daysRemaining} days`;
      const body =
        daysRemaining === 0
          ? `Hi ${user.name || "there"},\n\nYour LegalFlow Pro access ends today. To keep your matters, clients, billing, and documents fully accessible, renew your subscription now.\n\nRenew here: ${subscribeUrl}\n\nIf you have questions, reply to this email or call 0792 618 156.\n\n— LegalFlow Team`
          : `Hi ${user.name || "there"},\n\nYour LegalFlow Pro plan ends on ${endDateStr}. Since M-PESA payments don't renew automatically, you'll need to pay again to keep full access.\n\nRenew here: ${subscribeUrl}\n\nIf you have questions, reply to this email or call 0792 618 156.\n\n— LegalFlow Team`;

      try {
        await ctx.runAction(api.email.actions.sendEmail, {
          to: user.email,
          subject,
          text: body,
          html: body.replace(/\n/g, "<br/>"),
        });
        console.log(`Renewal reminder sent to ${user.email} (T-${daysRemaining})`);
      } catch (err) {
        console.error(`Failed to send renewal reminder to ${user.email}:`, err);
      }
    }
  },
});
