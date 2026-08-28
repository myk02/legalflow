import { internalAction } from "./_generated/server";
import { api, internal } from "./_generated/api";
import { v } from "convex/values";

export const sendTrialExpiryReminders = internalAction({
  args: {},
  handler: async (ctx) => {
    const allUsers = await ctx.runQuery(internal.users.listAllUsers);
    const now = Date.now();

    for (const user of allUsers) {
      // Skip anyone with paid access remaining (including cancel-at-period-end).
      if (
        (user.subscriptionStatus === "active" || user.subscriptionStatus === "cancelled") &&
        (!user.subscriptionEndDate || user.subscriptionEndDate >= now)
      ) {
        continue;
      }
      if (!user.trialEndDate) continue;

      const msRemaining = user.trialEndDate - now;
      const daysRemaining = Math.ceil(msRemaining / (24 * 60 * 60 * 1000));

      // Send at T-7, T-3, T-1 days, and on expiry day
      const shouldSend =
        daysRemaining === 7 ||
        daysRemaining === 3 ||
        daysRemaining === 1 ||
        daysRemaining === 0;

      if (!shouldSend) continue;
      if (!user.email) continue;

      const subject =
        daysRemaining > 0
          ? `Your LegalFlow trial ends in ${daysRemaining} day${daysRemaining === 1 ? "" : "s"}`
          : "Your LegalFlow trial has ended";

      const subscribeUrl = `${process.env.APP_URL || "http://localhost:8080"}/subscribe`;
      const body =
        daysRemaining > 0
          ? `Hi ${user.name || "there"},\n\nYour LegalFlow 14-day free trial is ending in ${daysRemaining} day${daysRemaining === 1 ? "" : "s"}. Subscribe by ${new Date(user.trialEndDate).toLocaleDateString()} to keep full access to your matters, clients, billing, and documents.\n\nSubscribe here: ${subscribeUrl}\n\nIf you have questions, reply to this email or call 0792 618 156.\n\n— LegalFlow Team`
          : `Hi ${user.name || "there"},\n\nYour LegalFlow 14-day free trial has ended. Your account is now in read-only mode — your data is preserved and you can still view everything.\n\nTo regain full access, subscribe here: ${subscribeUrl}\n\nIf you have questions, reply to this email or call 0792 618 156.\n\n— LegalFlow Team`;

      try {
        await ctx.runAction(api.email.actions.sendEmail, {
          to: user.email,
          subject,
          text: body,
          html: body.replace(/\n/g, "<br/>"),
        });
        console.log(`Trial reminder sent to ${user.email} (T-${daysRemaining})`);
      } catch (err) {
        console.error(`Failed to send trial reminder to ${user.email}:`, err);
      }
    }
  },
});
