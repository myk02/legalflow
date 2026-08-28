/**
 * Payment Reminder Management System
 * 
 * Enhanced payment reminder tracking and management
 * Tracks reminder history, schedules, and analytics
 */

import { v } from "convex/values";
import { query, mutation, internalMutation } from "./_generated/server";
import { requireStaff, getAuthUserId } from "./auth";
import { internal } from "./_generated/api";

/**
 * Get reminder history for an invoice
 */
export const getReminderHistory = query({
  args: {
    invoiceId: v.id("invoices"),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    
    const invoice = await ctx.db.get(args.invoiceId);
    if (!invoice) return [];
    
    const reminders = await ctx.db
      .query("communicationLog")
      .filter((q) =>
        q.and(
          q.eq(q.field("clientId"), invoice.clientId),
          q.eq(q.field("type"), "payment_reminder")
        )
      )
      .order("desc")
      .collect();
    
    // Filter to only this invoice's reminders
    return reminders.filter(r => 
      (r.subject ?? "").includes(invoice.invoiceNumber ?? "")
    );
  },
});

/**
 * Get all reminders sent in a date range
 */
export const getRemindersByDateRange = query({
  args: {
    startDate: v.number(),
    endDate: v.number(),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    
    const reminders = await ctx.db
      .query("communicationLog")
      .filter((q) => q.eq(q.field("type"), "payment_reminder"))
      .collect();
    
    return reminders.filter(
      (r) => r.sentDate >= args.startDate && r.sentDate <= args.endDate
    );
  },
});

/**
 * Get reminder statistics
 */
export const getReminderStats = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    
    const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
    const sevenDaysAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
    
    const allReminders = await ctx.db
      .query("communicationLog")
      .filter((q) => q.eq(q.field("type"), "payment_reminder"))
      .collect();
    
    const last30Days = allReminders.filter(r => r.sentDate >= thirtyDaysAgo);
    const last7Days = allReminders.filter(r => r.sentDate >= sevenDaysAgo);
    
    // Get unique clients who received reminders
    const uniqueClients = new Set(allReminders.map(r => r.clientId));
    
    return {
      totalSent: allReminders.length,
      last30Days: last30Days.length,
      last7Days: last7Days.length,
      uniqueClients: uniqueClients.size,
      avgPerMonth: last30Days.length > 0 ? last30Days.length : 0,
    };
  },
});

/**
 * Schedule a reminder to be sent at a specific time
 */
export const scheduleReminder = mutation({
  args: {
    invoiceId: v.id("invoices"),
    scheduledTime: v.number(),
    customMessage: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    
    const invoice = await ctx.db.get(args.invoiceId);
    if (!invoice) throw new Error("Invoice not found");
    
    const delayMs = args.scheduledTime - Date.now();
    
    if (delayMs < 0) {
      throw new Error("Cannot schedule reminder in the past");
    }
    
    // Schedule the reminder
    await ctx.scheduler.runAfter(delayMs, internal.invoiceReminders.sendReminderEmail, {
      invoiceId: args.invoiceId,
    });
    
    return { success: true, scheduledFor: args.scheduledTime };
  },
});

/**
 * Bulk send reminders to multiple invoices
 */
export const bulkSendReminders = mutation({
  args: {
    invoiceIds: v.array(v.id("invoices")),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    
    const results = {
      success: 0,
      failed: 0,
      errors: [] as string[],
    };
    
    for (const invoiceId of args.invoiceIds) {
      try {
        const invoice = await ctx.db.get(invoiceId);
        if (!invoice) {
          results.failed++;
          results.errors.push(`Invoice ${invoiceId} not found`);
          continue;
        }
        
        const client = await ctx.db.get(invoice.clientId);
        if (!client || !client.email) {
          results.failed++;
          results.errors.push(`No email found for invoice ${invoice.invoiceNumber}`);
          continue;
        }
        
        // Schedule the reminder
        await ctx.scheduler.runAfter(0, internal.invoiceReminders.sendReminderEmail, {
          invoiceId,
        });
        
        results.success++;
      } catch (error) {
        results.failed++;
        results.errors.push(`Error processing invoice ${invoiceId}: ${error}`);
      }
    }
    
    return results;
  },
});

/**
 * Get reminder configuration/settings
 */
export const getReminderSettings = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);

    const userId = await getAuthUserId(ctx);
    const settings = userId ? await ctx.db
      .query("settings")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first() : null;

    return {
      enabled: settings?.invoiceReminders ?? true,
      bankName: settings?.bankName,
      bankAccountNumber: settings?.bankAccountNumber,
      bankRoutingNumber: settings?.bankRoutingNumber,
      firmEmail: settings?.firmEmail,
      firmPhone: settings?.firmPhone,
      firmName: settings?.firmName,
    };
  },
});
