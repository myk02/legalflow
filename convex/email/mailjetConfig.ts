/**
 * Mailjet Configuration
 *
 * Mailjet is used for email campaigns and marketing emails.
 * Transactional emails use Resend.
 */

export const mailjetConfig = {
  apiKey: process.env.MJ_APIKEY_PUBLIC,
  secretKey: process.env.MJ_APIKEY_PRIVATE,
  fromEmail: process.env.MJ_FROM_EMAIL || process.env.FIRM_EMAIL || "LegalFlow <onboarding@resend.dev>",
  fromName: process.env.FIRM_NAME || "LegalFlow",
};

if (!mailjetConfig.apiKey || !mailjetConfig.secretKey) {
  console.warn(
    "Mailjet API keys are not set. Email campaigns will not work. " +
    "Set MJ_APIKEY_PUBLIC and MJ_APIKEY_PRIVATE in your Convex dashboard."
  );
}
