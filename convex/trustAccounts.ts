import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getAuthUserId, requireStaff } from "./auth";
import { getOwnedRecord, requireOwnedRecord } from "./lib/ownership";

export const list = query({
  args: { status: v.optional(v.string()) },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    if (args.status) {
      return await ctx.db
        .query("trustAccounts")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .filter((q) => q.eq(q.field("status"), args.status!))
        .collect();
    }

    return await ctx.db
      .query("trustAccounts")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
  },
});

export const getById = query({
  args: { id: v.id("trustAccounts") },
  handler: async (ctx, args) => {
    const account = await ctx.db.get(args.id);
    return await getOwnedRecord(ctx, account);
  },
});

export const create = mutation({
  args: {
    clientId: v.id("clients"),
    matterId: v.optional(v.id("matters")),
    accountName: v.string(),
    accountNumber: v.optional(v.string()),
    bankName: v.optional(v.string()),
    openingBalance: v.number(),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthorized");

    const client = await ctx.db.get(args.clientId);
    await requireOwnedRecord(ctx, client, "Client");

    if (args.matterId) {
      const matter = await ctx.db.get(args.matterId);
      await requireOwnedRecord(ctx, matter, "Matter");
    }

    const now = Date.now();
    return await ctx.db.insert("trustAccounts", {
      userId,
      clientId: args.clientId,
      matterId: args.matterId,
      accountName: args.accountName,
      accountNumber: args.accountNumber,
      bankName: args.bankName,
      openingBalance: args.openingBalance,
      currentBalance: args.openingBalance,
      status: "active",
      notes: args.notes,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const close = mutation({
  args: { id: v.id("trustAccounts") },
  handler: async (ctx, args) => {
    const account = await ctx.db.get(args.id);
    const ownedAccount = await requireOwnedRecord(ctx, account, "Trust account");

    if (ownedAccount.currentBalance !== 0) {
      throw new Error("Cannot close account with non-zero balance");
    }

    await ctx.db.patch(args.id, { status: "closed", updatedAt: Date.now() });
  },
});

export const deposit = mutation({
  args: {
    accountId: v.id("trustAccounts"),
    clientId: v.id("clients"),
    matterId: v.optional(v.id("matters")),
    amount: v.number(),
    description: v.string(),
    reference: v.optional(v.string()),
    category: v.optional(v.string()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthorized");

    if (!(args.amount > 0)) {
      throw new Error("Deposit amount must be greater than zero");
    }

    const account = await ctx.db.get(args.accountId);
    const ownedAccount = await requireOwnedRecord(ctx, account, "Trust account");

    const balanceBefore = ownedAccount.currentBalance;
    const balanceAfter = balanceBefore + args.amount;

    await ctx.db.patch(args.accountId, {
      currentBalance: balanceAfter,
      lastTransactionDate: Date.now(),
      updatedAt: Date.now(),
    });

    return await ctx.db.insert("trustTransactions", {
      trustAccountId: args.accountId,
      userId,
      clientId: args.clientId,
      matterId: args.matterId,
      type: "deposit",
      amount: args.amount,
      balanceBefore,
      balanceAfter,
      description: args.description,
      reference: args.reference,
      transactionDate: Date.now(),
      reconciled: false,
      createdBy: userId,
      createdAt: Date.now(),
      notes: args.notes,
      category: args.category,
    });
  },
});

export const withdraw = mutation({
  args: {
    accountId: v.id("trustAccounts"),
    clientId: v.id("clients"),
    matterId: v.optional(v.id("matters")),
    invoiceId: v.optional(v.id("invoices")),
    amount: v.number(),
    description: v.string(),
    reference: v.optional(v.string()),
    category: v.optional(v.string()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthorized");

    if (!(args.amount > 0)) {
      throw new Error("Withdrawal amount must be greater than zero");
    }

    const account = await ctx.db.get(args.accountId);
    const ownedAccount = await requireOwnedRecord(ctx, account, "Trust account");

    if (ownedAccount.currentBalance < args.amount) {
      throw new Error("Insufficient trust balance");
    }

    const balanceBefore = ownedAccount.currentBalance;
    const balanceAfter = balanceBefore - args.amount;

    await ctx.db.patch(args.accountId, {
      currentBalance: balanceAfter,
      lastTransactionDate: Date.now(),
      updatedAt: Date.now(),
    });

    return await ctx.db.insert("trustTransactions", {
      trustAccountId: args.accountId,
      userId,
      clientId: args.clientId,
      matterId: args.matterId,
      invoiceId: args.invoiceId,
      type: "withdrawal",
      amount: args.amount,
      balanceBefore,
      balanceAfter,
      description: args.description,
      reference: args.reference,
      transactionDate: Date.now(),
      reconciled: false,
      createdBy: userId,
      createdAt: Date.now(),
      notes: args.notes,
      category: args.category,
    });
  },
});

export const getTransactions = query({
  args: {
    accountId: v.id("trustAccounts"),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const account = await ctx.db.get(args.accountId);
    const ownedAccount = await getOwnedRecord(ctx, account);
    if (!ownedAccount) return [];

    return await ctx.db
      .query("trustTransactions")
      .withIndex("by_account", (q) => q.eq("trustAccountId", args.accountId))
      .order("desc")
      .take(args.limit || 100);
  },
});

export const transfer = mutation({
  args: {
    fromAccountId: v.id("trustAccounts"),
    toAccountId: v.id("trustAccounts"),
    amount: v.number(),
    description: v.string(),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthorized");

    if (!(args.amount > 0)) {
      throw new Error("Transfer amount must be greater than zero");
    }

    const fromAccount = await ctx.db.get(args.fromAccountId);
    const ownedFromAccount = await requireOwnedRecord(ctx, fromAccount, "Source account");

    const toAccount = await ctx.db.get(args.toAccountId);
    const ownedToAccount = await requireOwnedRecord(ctx, toAccount, "Destination account");

    if (ownedFromAccount.currentBalance < args.amount) {
      throw new Error("Insufficient balance in source account");
    }

    const fromBalanceBefore = ownedFromAccount.currentBalance;
    const fromBalanceAfter = fromBalanceBefore - args.amount;
    await ctx.db.patch(args.fromAccountId, {
      currentBalance: fromBalanceAfter,
      lastTransactionDate: Date.now(),
      updatedAt: Date.now(),
    });

    await ctx.db.insert("trustTransactions", {
      trustAccountId: args.fromAccountId,
      userId,
      clientId: ownedFromAccount.clientId,
      matterId: ownedFromAccount.matterId,
      type: "transfer",
      amount: -args.amount,
      balanceBefore: fromBalanceBefore,
      balanceAfter: fromBalanceAfter,
      description: `Transfer to ${ownedToAccount.accountName}: ${args.description}`,
      transactionDate: Date.now(),
      reconciled: false,
      createdBy: userId,
      createdAt: Date.now(),
      notes: args.notes,
    });

    const toBalanceBefore = ownedToAccount.currentBalance;
    const toBalanceAfter = toBalanceBefore + args.amount;
    await ctx.db.patch(args.toAccountId, {
      currentBalance: toBalanceAfter,
      lastTransactionDate: Date.now(),
      updatedAt: Date.now(),
    });

    await ctx.db.insert("trustTransactions", {
      trustAccountId: args.toAccountId,
      userId,
      clientId: ownedToAccount.clientId,
      matterId: ownedToAccount.matterId,
      type: "transfer",
      amount: args.amount,
      balanceBefore: toBalanceBefore,
      balanceAfter: toBalanceAfter,
      description: `Transfer from ${ownedFromAccount.accountName}: ${args.description}`,
      transactionDate: Date.now(),
      reconciled: false,
      createdBy: userId,
      createdAt: Date.now(),
      notes: args.notes,
    });
  },
});

export const getReconciliations = query({
  args: { accountId: v.id("trustAccounts") },
  handler: async (ctx, args) => {
    const account = await ctx.db.get(args.accountId);
    const ownedAccount = await getOwnedRecord(ctx, account);
    if (!ownedAccount) return [];

    return await ctx.db
      .query("trustReconciliation")
      .withIndex("by_account", (q) => q.eq("trustAccountId", args.accountId))
      .order("desc")
      .take(20);
  },
});

export const startReconciliation = mutation({
  args: {
    accountId: v.id("trustAccounts"),
    statementBalance: v.number(),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthorized");

    const account = await ctx.db.get(args.accountId);
    const ownedAccount = await requireOwnedRecord(ctx, account, "Trust account");

    const ledgerBalance = ownedAccount.currentBalance;
    const difference = args.statementBalance - ledgerBalance;

    if (difference === 0) {
      // Statement matches the ledger — every transaction on this account is
      // confirmed, so clear the pending-reconciliation backlog.
      const pending = await ctx.db
        .query("trustTransactions")
        .withIndex("by_account", (q) => q.eq("trustAccountId", args.accountId))
        .collect();
      const now = Date.now();
      for (const tx of pending) {
        if (!tx.reconciled) {
          await ctx.db.patch(tx._id, { reconciled: true, reconciledDate: now });
        }
      }
    }

    const status: "completed" | "discrepancy" = difference === 0 ? "completed" : "discrepancy";

    await ctx.db.insert("trustReconciliation", {
      trustAccountId: args.accountId,
      userId,
      statementBalance: args.statementBalance,
      ledgerBalance,
      difference,
      reconciliationDate: Date.now(),
      status,
      notes: args.notes,
      completedBy: difference === 0 ? userId : undefined,
      completedAt: difference === 0 ? Date.now() : undefined,
      createdAt: Date.now(),
    });

    return { status, difference };
  },
});

export const markReconciled = mutation({
  args: {
    transactionIds: v.array(v.id("trustTransactions")),
    reconciliationId: v.optional(v.id("trustReconciliation")),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Unauthorized");

    const now = Date.now();
    for (const txId of args.transactionIds) {
      const transaction = await ctx.db.get(txId);
      if (!transaction || transaction.userId !== userId) {
        throw new Error("Transaction not found");
      }
      await ctx.db.patch(txId, {
        reconciled: true,
        reconciledDate: now,
      });
    }
  },
});

export const summary = query({
  handler: async (ctx) => {
    await requireStaff(ctx);
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return {
        totalAccounts: 0,
        totalBalance: 0,
        pendingReconciliation: 0,
        recentTransactions: [],
        accounts: [],
      };
    }

    const accounts = await ctx.db
      .query("trustAccounts")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .filter((q) => q.eq(q.field("status"), "active"))
      .collect();

    const totalBalance = accounts.reduce((sum, a) => sum + a.currentBalance, 0);

    const allTransactions = await ctx.db
      .query("trustTransactions")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .take(50);

    const pendingReconciliation = allTransactions.filter((t) => !t.reconciled).length;

    return {
      totalAccounts: accounts.length,
      totalBalance,
      pendingReconciliation,
      recentTransactions: allTransactions.slice(0, 10),
      accounts,
    };
  },
});
