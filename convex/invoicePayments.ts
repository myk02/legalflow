/**
 * Online invoice payments (Paystack — M-PESA / card).
 *
 * Flow for the public, token-gated pay page (/billing/invoice/:token/pay):
 *   1. Page calls `initializeInvoicePayment({ token, method })` — no auth
 *      required; the random invoice token is the capability. The secret key
 *      never leaves the server.
 *   2. Frontend opens the Paystack popup via `resumeTransaction(accessCode)`.
 *   3a. Paystack webhook `charge.success` with metadata.kind === "invoice"
 *       is applied idempotently (http.ts → applySuccessfulInvoicePayment).
 *   3b. Fallback: on redirect back with ?reference=…, the page calls
 *       `confirmInvoicePayment` which re-verifies server-to-server.
 *
 * Amounts are the outstanding balance in KES at initialize time.
 */

import { action, query } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import {
  PAYSTACK_CURRENCY,
  buildReference,
  toSubunits,
} from "./lib/paystackLogic";

const PAYSTACK_API = "https://api.paystack.co";
const APP_URL = process.env.APP_URL || "http://localhost:8080";

function requireSecretKey(): string {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) throw new Error("Online payments are not configured yet.");
  return secret;
}

async function paystackRequest<T>(
  path: string,
  init: { method: "GET" | "POST"; body?: Record<string, unknown> }
): Promise<T> {
  const secret = requireSecretKey();
  const response = await fetch(`${PAYSTACK_API}${path}`, {
    method: init.method,
    headers: {
      Authorization: `Bearer ${secret}`,
      "Content-Type": "application/json",
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
  });
  const json = (await response.json().catch(() => null)) as
    | { status?: boolean; message?: string; data?: T }
    | null;
  if (!json || json.status !== true || json.data === undefined) {
    throw new Error(json?.message || `Paystack request failed (${response.status})`);
  }
  return json.data;
}

/** Publishable checkout config for the public pay page. */
export const getPublicPayConfig = query({
  args: {},
  handler: async () => {
    const publicKey = process.env.PAYSTACK_PUBLIC_KEY || "";
    if (publicKey.startsWith("sk_")) return { publicKey: "", currency: PAYSTACK_CURRENCY };
    return { publicKey, currency: PAYSTACK_CURRENCY };
  },
});

/** Internal context for a token — also used by the pay page itself. */
export const getInvoicePaymentContext = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    if (!args.token || args.token.length < 16) return null;
    const invoice = await ctx.db
      .query("invoices")
      .withIndex("by_public_token", (q) => q.eq("publicToken", args.token))
      .first();
    if (!invoice) return null;

    // Outstanding balance across all recorded payments.
    const priorPayments = await ctx.db
      .query("payments")
      .withIndex("by_invoice", (q) => q.eq("invoiceId", invoice._id))
      .collect();
    const paid = priorPayments.reduce((sum, p) => sum + p.amount, 0);
    const balanceDue = Math.max(0, Math.round((invoice.total - paid) * 100) / 100);

    const client = await ctx.db.get(invoice.clientId);
    const settings = invoice.userId
      ? await ctx.db
          .query("settings")
          .withIndex("by_user", (q) => q.eq("userId", invoice.userId))
          .first()
      : null;

    return {
      invoiceNumber: invoice.invoiceNumber ?? "",
      balanceDue,
      isSettled: balanceDue <= 0,
      payerEmail: client?.email ?? "",
      firmName: settings?.firmName ?? "",
    };
  },
});

function safeCallbackBase(origin: string | undefined): string {
  let base = APP_URL;
  if (origin) {
    try {
      const requested = new URL(origin);
      const appOrigin = new URL(APP_URL).origin;
      const isLocalhost =
        requested.hostname === "localhost" ||
        requested.hostname === "127.0.0.1" ||
        requested.hostname.endsWith(".localhost");
      const protocolOk =
        requested.protocol === "https:" ||
        (isLocalhost && requested.protocol === "http:");
      if ((requested.origin === appOrigin || isLocalhost) && protocolOk) {
        base = requested.origin;
      }
    } catch {
      // keep APP_URL fallback
    }
  }
  return base;
}

/**
 * Step 1 — initialize an invoice payment. Public by design: the caller must
 * present the invoice's random public token.
 */
export const initializeInvoicePayment = action({
  args: {
    token: v.string(),
    method: v.union(v.literal("card"), v.literal("mpesa")),
    payerEmail: v.optional(v.string()),
    callbackOrigin: v.optional(v.string()),
  },
  handler: async (
    ctx,
    args
  ): Promise<{
    accessCode: string;
    authorizationUrl: string;
    reference: string;
    amountKes: number;
    currency: string;
  }> => {
    const info: {
      invoiceId: string;
      balanceDue: number;
      isSettled: boolean;
      payerEmail: string;
      invoiceNumber: string;
    } | null = await ctx.runQuery(internal.invoicePaymentsInternal.getContextByToken, {
      token: args.token,
    });
    if (!info) throw new Error("This payment link is invalid.");
    if (info.isSettled) throw new Error("This invoice is already fully paid.");

    const email = (args.payerEmail || info.payerEmail || "").trim();
    if (!email) {
      throw new Error(
        "No email address is associated with this invoice. Please provide one to pay."
      );
    }

    const callbackBase = safeCallbackBase(args.callbackOrigin);
    const random =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
    const reference = buildReference(`invpay-${args.token.slice(0, 12)}`, Date.now(), random.slice(0, 8));

    interface InitializeResponse {
      access_code: string;
      authorization_url: string;
      reference: string;
    }
    const data: InitializeResponse = await paystackRequest("/transaction/initialize", {
      method: "POST",
      body: {
        email,
        amount: toSubunits(info.balanceDue),
        currency: PAYSTACK_CURRENCY,
        reference,
        callback_url: `${callbackBase}/billing/invoice/${args.token}/pay`,
        channels: args.method === "mpesa" ? ["mobile_money"] : ["card"],
        metadata: {
          kind: "invoice",
          invoiceId: info.invoiceId,
          publicToken: args.token,
          method: args.method,
          custom_fields: [
            { display_name: "Invoice", variable_name: "invoice", value: info.invoiceNumber },
          ],
        },
      },
    });

    return {
      accessCode: data.access_code,
      authorizationUrl: data.authorization_url,
      reference: data.reference,
      amountKes: info.balanceDue,
      currency: PAYSTACK_CURRENCY,
    };
  },
});

/**
 * Step 3 (fallback path) — verify a completed invoice payment against the
 * Paystack API and record it. Idempotent per reference.
 */
export const confirmInvoicePayment = action({
  args: { token: v.string(), reference: v.string() },
  handler: async (
    ctx,
    args
  ): Promise<{ ok: boolean; alreadyProcessed: boolean }> => {
    interface VerifiedTransaction {
      status: string;
      reference: string;
      amount: number;
      currency: string;
      channel?: string;
      paid_at?: string;
      customer?: { customer_code?: string; email?: string };
      metadata?: Record<string, unknown>;
    }
    const tx: VerifiedTransaction = await paystackRequest(
      `/transaction/verify/${encodeURIComponent(args.reference)}`,
      { method: "GET" }
    );

    if (tx.status !== "success") {
      throw new Error(`Payment not successful (status: ${tx.status}).`);
    }

    const metadata = (tx.metadata || {}) as {
      kind?: unknown;
      publicToken?: unknown;
    };
    if (metadata.kind !== "invoice" || metadata.publicToken !== args.token) {
      throw new Error("This payment cannot be matched to this invoice link.");
    }

    const existing = await ctx.runQuery(internal.paystackInternal.getPaymentByReference, {
      reference: tx.reference,
    });
    if (existing) {
      return { ok: true, alreadyProcessed: true };
    }

    await ctx.runMutation(internal.invoicePaymentsInternal.applySuccessfulInvoicePayment, {
      reference: tx.reference,
      amountSubunits: tx.amount,
      currency: tx.currency,
      channel: tx.channel,
      paidAt: tx.paid_at ? Date.parse(tx.paid_at) : Date.now(),
      publicToken: args.token,
      payerEmail: tx.customer?.email,
      source: "verify",
    });

    return { ok: true, alreadyProcessed: false };
  },
});
