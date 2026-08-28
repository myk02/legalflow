/**
 * Internal functions for recurring invoice generation
 * Called by CRON jobs to automatically create invoices
 */

import { internalMutation } from "./_generated/server";
import { api } from "./_generated/api";

// Calculate next generation date based on frequency
function calculateNextDate(currentDate: number, frequency: string, dayOfMonth?: number): number {
  const current = new Date(currentDate);
  
  switch (frequency) {
    case "weekly":
      current.setDate(current.getDate() + 7);
      break;
    case "biweekly":
      current.setDate(current.getDate() + 14);
      break;
    case "monthly":
      if (dayOfMonth) {
        current.setMonth(current.getMonth() + 1);
        current.setDate(dayOfMonth);
      } else {
        current.setMonth(current.getMonth() + 1);
      }
      break;
    case "quarterly":
      current.setMonth(current.getMonth() + 3);
      break;
    case "yearly":
      current.setFullYear(current.getFullYear() + 1);
      break;
  }
  
  return current.getTime();
}

// Generate invoices that are due
export const generateDueInvoices = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    
    // Get all active recurring invoices that are due
    const recurringInvoices = await ctx.db
      .query("recurringInvoices")
      .filter((q) => 
        q.and(
          q.eq(q.field("isActive"), true),
          q.lte(q.field("nextGeneration"), now)
        )
      )
      .collect();


    for (const recurring of recurringInvoices) {
      try {
        // Check if we've passed the end date
        if (recurring.endDate && now > recurring.endDate) {
          await ctx.db.patch(recurring._id, { isActive: false });
          continue;
        }

        // Get the client
        const client = await ctx.db.get(recurring.clientId);
        if (!client) {
          console.error(`Client not found for recurring invoice ${recurring._id}`);
          continue;
        }

        // Use the userId from the recurring invoice record
        const userId = recurring.userId;

        // Generate invoice number
        const existingInvoices = await ctx.db.query("invoices").withIndex("by_user", (q) => q.eq("userId", userId)).collect();
        const invoiceNumber = `INV-${new Date().getFullYear()}-${(existingInvoices.length + 1).toString().padStart(4, "0")}`;

        // Create the invoice
        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + 30);

        await ctx.db.insert("invoices", {
          userId,
          clientId: recurring.clientId,
          matterId: recurring.matterId,
          invoiceNumber,
          issueDate: now,
          date: now,
          dueDate: dueDate.getTime(),
          lineItems: [
            {
              description: recurring.description,
              quantity: 1,
              rate: recurring.amount,
              amount: recurring.amount,
            },
          ],
          subtotal: recurring.amount,
          total: recurring.amount,
          status: "draft",
          notes: `Auto-generated from recurring invoice schedule (${recurring.frequency})`,
          publicToken: `inv_${(typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
            ? crypto.randomUUID()
            : `${Math.random().toString(36).slice(2)}${now.toString(36)}`
          ).replace(/-/g, "")}`,
        });

        // Calculate next generation date
        const nextGeneration = calculateNextDate(recurring.nextGeneration, recurring.frequency ?? "monthly", recurring.dayOfMonth);

        // Update recurring invoice record
        await ctx.db.patch(recurring._id, {
          lastGenerated: now,
          nextGeneration,
        });

      } catch (error) {
        console.error(`Error generating invoice for recurring ${recurring._id}:`, error);
      }
    }

    return { generated: recurringInvoices.length };
  },
});
