import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Reminder/notification schedule (Phase 3d): staggered so no two fan-out
// jobs share a slot. Order matters: recurring invoices generate (7:30)
// before invoice reminders scan (9:00).
//
//  7:00 Mon  weekly digest            notificationCrons.sendWeeklyDigest
//  7:30      recurring invoices       recurringInvoicesInternal.generateDueInvoices
//  8:00      appointment reminders    notificationCrons.sendAppointmentReminders
//  8:30      task reminders           notificationCrons.sendTaskReminders
//  9:00      invoice reminders        invoiceReminders.sendAutomatedReminders
//  9:15      lead reminder emails     email/leadAutomation.sendReminderEmails
//  9:30,17:30 signature reminders    esignatureReminders.sendSignatureReminders
// 10:00      trial expiry             trialReminders.sendTrialExpiryReminders
// 10:30      subscription renewals    subscriptionReminders.sendRenewalReminders
//  0,6,12,18 lead follow-ups          email/leadAutomation.sendFollowUpEmails
//  hourly    automation engine        aiAgent/automation.runAutomationEngine
//  30 min    scheduled reports        reports/scheduler.processScheduled

// Lead Email Automation Cron Jobs
// Check for leads needing follow-up emails every 6 hours
crons.cron(
  "send-followup-emails",
  "0 0,6,12,18 * * *", // Run at midnight, 6am, noon, 6pm UTC
  internal.email.leadAutomation.sendFollowUpEmails
);

// Check for leads needing reminder emails daily at 9:15am (after invoices)
crons.daily(
  "send-reminder-emails",
  { hourUTC: 9, minuteUTC: 15 },
  internal.email.leadAutomation.sendReminderEmails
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

// Generate recurring invoices daily at 7:30 AM UTC (before reminder scans)
crons.daily(
  "generate-recurring-invoices",
  { hourUTC: 7, minuteUTC: 30 },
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

// Send task reminders daily at 8:30 AM UTC
// Checks for tasks due today and overdue tasks
crons.daily(
  "send-task-reminders",
  { hourUTC: 8, minuteUTC: 30 },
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
  "30 9,17 * * *", // 9:30 AM and 5:30 PM UTC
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
crons.interval(
  "process-scheduled-reports",
  { minutes: 30 },
  internal.reports.scheduler.processScheduled
);

export default crons;
