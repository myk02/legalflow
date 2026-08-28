import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Type-safe access to email namespace
const emailLeadAutomation = internal["email/leadAutomation" as keyof typeof internal] as any;

// Lead Email Automation Cron Jobs
// Check for leads needing follow-up emails every 6 hours
crons.cron(
  "send-followup-emails",
  "0 0,6,12,18 * * *", // Run at midnight, 6am, noon, 6pm UTC
  emailLeadAutomation.sendFollowUpEmails
);

// Check for leads needing reminder emails daily at 9am
crons.daily(
  "send-reminder-emails",
  { hourUTC: 9, minuteUTC: 0 }, // Run daily at 9am UTC
  emailLeadAutomation.sendReminderEmails
);

// Run automation engine every hour
crons.interval(
  "automation-engine",
  { hours: 1 }, // Run every hour
  internal.aiAgent.automation.runAutomationEngine
);

// You can also run it more frequently for testing
// crons.interval(
//   "automation-engine",
//   { minutes: 5 }, // Run every 5 minutes
//   internal.aiAgent.automation.runAutomationEngine
// );

// Generate recurring invoices daily at 8 AM UTC
crons.daily(
  "generate-recurring-invoices",
  { hourUTC: 8, minuteUTC: 0 },
  internal.recurringInvoicesInternal.generateDueInvoices
);

// Send automated invoice payment reminders daily at 9 AM UTC
// Checks for invoices due in 3 days or overdue
crons.daily(
  "send-invoice-reminders",
  { hourUTC: 9, minuteUTC: 0 },
  internal.invoiceReminders.sendAutomatedReminders
);

// Send appointment reminders daily at 8 AM UTC
// Checks for appointments starting in ~24 hours
crons.daily(
  "send-appointment-reminders",
  { hourUTC: 8, minuteUTC: 0 },
  internal.notificationCrons.sendAppointmentReminders
);

// Send task reminders daily at 8 AM UTC
// Checks for tasks due today and overdue tasks
crons.daily(
  "send-task-reminders",
  { hourUTC: 8, minuteUTC: 0 },
  internal.notificationCrons.sendTaskReminders
);

// Send weekly digest every Monday at 7 AM UTC
crons.cron(
  "send-weekly-digest",
  "0 7 * * 1", // Every Monday at 7 AM UTC
  internal.notificationCrons.sendWeeklyDigest
);

// Send e-signature reminders twice a day (morning + afternoon UTC)
crons.cron(
  "send-signature-reminders",
  "0 9,17 * * *", // 9 AM and 5 PM UTC
  internal.esignatureReminders.sendSignatureReminders
);

// Send trial expiry reminder emails daily at 10 AM UTC
// Checks for users with trials ending in 7, 3, or 1 day(s) or expired today
crons.daily(
  "send-trial-expiry-reminders",
  { hourUTC: 10, minuteUTC: 0 },
  internal.trialReminders.sendTrialExpiryReminders
);

// Send renewal reminders for one-time payments (M-PESA, or cards when no
// Paystack plan codes are configured) at T-3 and expiry day, 10:30 AM UTC
crons.daily(
  "send-subscription-renewal-reminders",
  { hourUTC: 10, minuteUTC: 30 },
  internal.subscriptionReminders.sendRenewalReminders
);

// Process due scheduled reports every 30 minutes (executes + emails them)
const reportScheduler = internal["reports/scheduler" as keyof typeof internal] as any;
crons.interval(
  "process-scheduled-reports",
  { minutes: 30 },
  reportScheduler.processScheduled
);

export default crons;
