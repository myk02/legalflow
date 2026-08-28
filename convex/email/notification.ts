/**
 * Email Notification Service
 * 
 * All notifications now send via Resend through the email actions module.
 * This file provides convenience wrappers for common notification patterns.
 */

import { action } from "../_generated/server";
import { v } from "convex/values";
import { api } from "../_generated/api";
import { emailConfig } from "./config";

/**
 * Send appointment confirmation email
 */
export const sendAppointmentConfirmation = action({
  args: {
    to: v.string(),
    clientName: v.optional(v.string()),
    appointmentDate: v.string(),
    appointmentTime: v.string(),
    location: v.optional(v.string()),
    lawyerName: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<unknown> => {
    return await ctx.runAction(api.email.actions.sendAppointmentConfirmation, {
      to: args.to,
      appointmentDate: args.appointmentDate,
      appointmentTime: args.appointmentTime,
      clientName: args.clientName,
      location: args.location,
    });
  },
});

/**
 * Send appointment reminder email
 */
export const sendAppointmentReminder = action({
  args: {
    to: v.string(),
    clientName: v.optional(v.string()),
    appointmentDate: v.string(),
    appointmentTime: v.string(),
  },
  handler: async (ctx, args): Promise<unknown> => {
    return await ctx.runAction(api.email.actions.sendAppointmentReminder, {
      to: args.to,
      appointmentDate: args.appointmentDate,
      appointmentTime: args.appointmentTime,
      clientName: args.clientName,
    });
  },
});

/**
 * Send appointment cancellation email
 */
export const sendAppointmentCancellation = action({
  args: {
    to: v.string(),
    clientName: v.optional(v.string()),
    appointmentDate: v.string(),
    appointmentTime: v.string(),
    reason: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<unknown> => {
    return await ctx.runAction(api.email.actions.sendAppointmentCancellation, {
      to: args.to,
      appointmentDate: args.appointmentDate,
      appointmentTime: args.appointmentTime,
      clientName: args.clientName,
      reason: args.reason,
    });
  },
});

/**
 * Send client welcome email
 */
export const sendWelcomeEmail = action({
  args: {
    to: v.string(),
    clientFirstName: v.string(),
    clientLastName: v.string(),
    matterType: v.string(),
    assignedAttorneyName: v.optional(v.string()),
    assignedAttorneyEmail: v.optional(v.string()),
    assignedAttorneyPhone: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<unknown> => {
    return await ctx.runAction(api.email.actions.sendClientWelcomeEmail, {
      clientFirstName: args.clientFirstName,
      clientLastName: args.clientLastName,
      clientEmail: args.to,
      matterType: args.matterType,
      assignedAttorneyName: args.assignedAttorneyName,
      assignedAttorneyEmail: args.assignedAttorneyEmail,
      assignedAttorneyPhone: args.assignedAttorneyPhone,
    });
  },
});

/**
 * Send invoice reminder email
 */
export const sendInvoiceReminder = action({
  args: {
    to: v.string(),
    clientName: v.optional(v.string()),
    invoiceNumber: v.string(),
    amount: v.number(),
    dueDate: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<unknown> => {
    return await ctx.runAction(api.email.actions.sendInvoiceReminder, {
      to: args.to,
      clientName: args.clientName,
      invoiceNumber: args.invoiceNumber,
      amount: args.amount,
      dueDate: args.dueDate,
    });
  },
});
