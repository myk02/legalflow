/**
 * Payment Methods Configuration
 * Manage payment method settings for invoices
 */

import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireStaff } from "./auth";

const detailSchema = v.array(v.object({
  label: v.string(),
  value: v.string(),
}));

// Get all payment methods
export const listPaymentMethods = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    const methods = await ctx.db
      .query("paymentMethods")
      .withIndex("by_user_id", (q) => q.eq("userId", identity.subject))
      .filter((q) => q.eq(q.field("isActive"), true))
      .collect();
    
    return methods;
  },
});

// Get payment methods by IDs (for invoice display)
export const getPaymentMethodsByIds = query({
  args: {
    methodIds: v.array(v.id("paymentMethods")),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    const methods: any[] = [];
    for (const methodId of args.methodIds) {
      const method = await ctx.db.get(methodId);
      if (method && method.userId === identity.subject && method.isActive) {
        methods.push(method);
      }
    }
    
    return methods;
  },
});

// Add payment method
export const addPaymentMethod = mutation({
  args: {
    type: v.string(),
    displayName: v.string(),
    isDefault: v.boolean(),
    details: detailSchema,
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Not authenticated");
    }

    // If this is set as default, unset other defaults
    if (args.isDefault) {
      const existingMethods = await ctx.db
        .query("paymentMethods")
        .withIndex("by_user_id", (q) => q.eq("userId", identity.subject))
        .collect();
      
      for (const method of existingMethods) {
        if (method.isDefault) {
          await ctx.db.patch(method._id, { isDefault: false });
        }
      }
    }

    const methodId = await ctx.db.insert("paymentMethods", {
      userId: identity.subject,
      type: args.type,
      displayName: args.displayName,
      isDefault: args.isDefault,
      details: args.details,
      isActive: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    return { success: true, methodId };
  },
});

// Update payment method
export const updatePaymentMethod = mutation({
  args: {
    methodId: v.id("paymentMethods"),
    displayName: v.optional(v.string()),
    isDefault: v.optional(v.boolean()),
    details: v.optional(detailSchema),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Not authenticated");
    }

    const updates: any = {
      updatedAt: Date.now(),
    };

    if (args.displayName) updates.displayName = args.displayName;
    if (args.details) updates.details = args.details;
    
    // If setting as default, unset other defaults
    if (args.isDefault) {
      const existingMethods = await ctx.db
        .query("paymentMethods")
        .withIndex("by_user_id", (q) => q.eq("userId", identity.subject))
        .collect();
      
      for (const method of existingMethods) {
        if (method.isDefault && method._id !== args.methodId) {
          await ctx.db.patch(method._id, { isDefault: false });
        }
      }
      updates.isDefault = true;
    }

    await ctx.db.patch(args.methodId, updates);

    return { success: true };
  },
});

// Delete payment method
export const deletePaymentMethod = mutation({
  args: {
    methodId: v.id("paymentMethods"),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    
    await ctx.db.patch(args.methodId, {
      isActive: false,
      updatedAt: Date.now(),
    });

    return { success: true };
  },
});
