/**
 * Email Configuration
 *
 * Primary email provider: Resend (https://resend.com)
 * The RESEND_API_KEY environment variable must be set in Convex dashboard.
 *
 * Optional: Verify a custom domain in Resend dashboard and update FROM_EMAIL
 * to use your own domain (e.g. "LegalFlow <noreply@yourdomain.com>").
 */

export const emailConfig = {
  resend: {
    apiKey: process.env.RESEND_API_KEY,
  },
  from: {
    email: process.env.FROM_EMAIL || "LegalFlow <onboarding@resend.dev>",
    name: process.env.FIRM_NAME || "LegalFlow Legal Practice",
  },
  firm: {
    name: process.env.FIRM_NAME || "Your Law Firm",
    address: process.env.FIRM_ADDRESS || "",
    phone: process.env.FIRM_PHONE || "",
    email: process.env.FIRM_EMAIL || "",
    website: process.env.FIRM_WEBSITE || "",
  },
  appUrl: process.env.APP_URL || "http://localhost:8080",
  replyTo: process.env.FIRM_EMAIL || "wrootmike@gmail.com",
};
