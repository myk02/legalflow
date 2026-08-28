/**
 * Paystack subscription payments for LegalFlow Pro.
 *
 * Pricing: KES 1,500/month or KES 12,000/year (Kenyan Shilling).
 *
 * Flow (per https://paystack.com/docs/payments/accept-payments/):
 *   1. Frontend asks this backend to initialize a transaction
 *      (`initializeSubscriptionTransaction`) — the secret key never leaves
 *      the server.
 *   2. Frontend opens the Paystack popup via `resumeTransaction(accessCode)`.
 *   3. On success the frontend calls `confirmSubscription(reference)`; this
 *      re-verifies the transaction server-to-server before granting access.
 *   4. Renewals arrive via the `charge.success` webhook in http.ts, which
 *      calls `internal.paystackInternal.applySuccessfulPayment`.
 *
 * Required Convex env vars:
 *   PAYSTACK_SECRET_KEY   sk_live_... / sk_test_...
 *   PAYSTACK_PUBLIC_KEY   pk_live_... / pk_test_...
 * Optional:
 *   PAYSTACK_MONTHLY_PLAN_CODE   PLN_... (enables auto-renewal for cards)
 *   PAYSTACK_YEARLY_PLAN_CODE    PLN_...
 *   APP_URL                      used as transaction callback_url
 */

import { action, query } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import {
  PLAN_AMOUNTS_SUBUNITS,
  PAYSTACK_CURRENCY,
  buildReference,
  isValidPlanCode,
  resolvePlan,
} from "./lib/paystackLogic";

const PAYSTACK_API = "https://api.paystack.co";
const APP_URL = process.env.APP_URL || "http://localhost:8080";

function planCodes() {
  return {
    monthly: isValidPlanCode(process.env.PAYSTACK_MONTHLY_PLAN_CODE)
      ? process.env.PAYSTACK_MONTHLY_PLAN_CODE
      : undefined,
    yearly: isValidPlanCode(process.env.PAYSTACK_YEARLY_PLAN_CODE)
      ? process.env.PAYSTACK_YEARLY_PLAN_CODE
      : undefined,
  };
}

function requireSecretKey(): string {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) throw new Error("Paystack is not configured (PAYSTACK_SECRET_KEY missing).");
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

/** Public (publishable) checkout configuration for the frontend. */
export const publicConfig = query({
  args: {},
  handler: async () => {
    // Public key is a publishable key — safe to expose to clients.
    const publicKey = process.env.PAYSTACK_PUBLIC_KEY || "";
    if (publicKey.startsWith("sk_")) throw new Error("Invalid Paystack public key configured.");
    const codes = planCodes();
    return {
      publicKey,
      currency: PAYSTACK_CURRENCY,
      monthlyPriceKes: 1500,
      yearlyPriceKes: 12000,
      monthlyPlanCode: codes.monthly ?? null,
      yearlyPlanCode: codes.yearly ?? null,
      plansConfigured: Boolean(codes.monthly && codes.yearly),
    };
  },
});

/**
 * Step 1 of checkout — initialize a transaction on the backend so the secret
 * key never reaches the browser, then the popup resumes it client-side.
 *
 * Payment methods (https://paystack.com/docs/payments/payment-channels/#m-pesa):
 *   - card  : attaches the Paystack plan so cards auto-renew each cycle.
 *   - mpesa : one-time charge via M-PESA STK push (auto-renewal is not
 *             supported for mobile money; renewals are handled by the
 *             charge.success webhook when the customer pays again).
 */
export const initializeSubscriptionTransaction = action({
  args: {
    plan: v.union(v.literal("monthly"), v.literal("yearly")),
    callbackOrigin: v.optional(v.string()),
    method: v.optional(v.union(v.literal("card"), v.literal("mpesa"))),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const clerkId = identity.subject;

    const method = args.method ?? "card";

    const user = await ctx.runQuery(internal.paystackInternal.getUserByClerkId, { clerkId });
    if (!user) throw new Error("User not found. Please complete onboarding first.");

    // Use the calling app's origin when provided so redirects land back on
    // the correct deployment (dev vs production). Only same-origin-as-APP_URL
    // and localhost origins are honoured — an arbitrary redirect target must
    // not be settable by clients. Anything else falls back to APP_URL.
    let callbackBase = APP_URL;
    if (args.callbackOrigin) {
      try {
        const requested = new URL(args.callbackOrigin);
        const appOrigin = new URL(APP_URL).origin;
        const isLocalhost =
          requested.hostname === "localhost" ||
          requested.hostname === "127.0.0.1" ||
          requested.hostname.endsWith(".localhost");
        const protocolOk =
          requested.protocol === "https:" ||
          (isLocalhost && requested.protocol === "http:");
        if ((requested.origin === appOrigin || isLocalhost) && protocolOk) {
          callbackBase = requested.origin;
        }
      } catch {
        // keep APP_URL fallback for malformed input
      }
    }

    const email = (user.email || identity.email || "").trim();
    if (!email) throw new Error("A valid email address is required to subscribe.");

    // Plan codes enable automatic card renewals; M-PESA charges are
    // one-time, so the plan code is intentionally omitted for them.
    const planCode = method === "card" ? planCodes()[args.plan] : undefined;
    const amountSubunits = PLAN_AMOUNTS_SUBUNITS[args.plan];

    const random =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
    const reference = buildReference(clerkId, Date.now(), random.slice(0, 8));

    interface InitializeResponse {
      access_code: string;
      authorization_url: string;
      reference: string;
    }
    const data: InitializeResponse = await paystackRequest("/transaction/initialize", {
      method: "POST",
      body: {
        email,
        amount: amountSubunits,
        currency: PAYSTACK_CURRENCY,
        ...(planCode ? { plan: planCode } : {}),
        reference,
        callback_url: `${callbackBase}/subscribe`,
        channels: method === "mpesa" ? ["mobile_money"] : ["card"],
        metadata: {
          clerkId,
          plan: args.plan,
          method,
          custom_fields: [
            { display_name: "Plan", variable_name: "plan", value: args.plan },
          ],
        },
      },
    });

    return {
      accessCode: data.access_code,
      authorizationUrl: data.authorization_url,
      reference: data.reference,
      currency: PAYSTACK_CURRENCY,
    };
  },
});

/**
 * Step 3 of checkout — verify a completed payment against the Paystack API
 * and activate the subscription only if everything matches.
 */
export const confirmSubscription = action({
  args: { reference: v.string() },
  handler: async (
    ctx,
    args
  ): Promise<{ ok: boolean; alreadyProcessed: boolean; plan: "monthly" | "yearly" }> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const clerkId = identity.subject;

    interface VerifiedTransaction {
      status: string;
      reference: string;
      amount: number;
      currency: string;
      channel?: string;
      paid_at?: string;
      customer?: { customer_code?: string; email?: string };
      metadata?: Record<string, unknown>;
      plan?: { plan_code?: string } | null;
    }
    const tx: VerifiedTransaction = await paystackRequest(
      `/transaction/verify/${encodeURIComponent(args.reference)}`,
      { method: "GET" }
    );

    if (tx.status !== "success") {
      throw new Error(`Payment not successful (status: ${tx.status}).`);
    }

    // Ownership: every LegalFlow checkout stamps metadata.clerkId at
    // initialize time, so a confirmable payment must belong to the caller.
    // Transactions without it (e.g. manual dashboard charges) can never be
    // claimed through this path — the webhook handles those instead.
    const metadata = (tx.metadata || {}) as { clerkId?: unknown };
    if (metadata.clerkId !== clerkId) {
      throw new Error("This payment cannot be attributed to your account.");
    }

    const plan = resolvePlan(tx, planCodes());
    if (!plan) {
      throw new Error(
        `Payment does not match any LegalFlow plan (${tx.amount} ${tx.currency}).`
      );
    }

    const existing = await ctx.runQuery(internal.paystackInternal.getPaymentByReference, {
      reference: tx.reference,
    });
    if (existing) {
      return { ok: true, alreadyProcessed: true, plan: existing.plan === "yearly" ? "yearly" : "monthly" };
    }

    const result = await ctx.runMutation(internal.paystackInternal.applySuccessfulPayment, {
      reference: tx.reference,
      plan,
      amount: tx.amount,
      currency: tx.currency,
      clerkId,
      email: tx.customer?.email,
      customerCode: tx.customer?.customer_code,
      channel: tx.channel,
      paidAt: tx.paid_at ? Date.parse(tx.paid_at) : Date.now(),
      source: "verify",
    });

    if (!result.applied) {
      throw new Error(result.reason || "Could not apply payment to your account.");
    }

    return { ok: true, alreadyProcessed: false, plan };
  },
});

/**
 * 7-day money-back guarantee (ToS §4.2): the account owner may refund
 * their FIRST subscription payment within 7 days. Calls the Paystack
 * refund API server-side and revokes paid access on success.
 */
export const requestMoneyBackRefund = action({
  args: { reference: v.string() },
  handler: async (
    ctx,
    args
  ): Promise<{ ok: boolean; message: string }> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const clerkId = identity.subject;

    const ledger = await ctx.runQuery(internal.paystackInternal.getPaymentByReference, {
      reference: args.reference,
    });
    if (!ledger || ledger.clerkId !== clerkId) {
      throw new Error("Payment not found on your account.");
    }
    if (ledger.status === "refunded") {
      throw new Error("This payment has already been refunded.");
    }

    const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
    if (Date.now() - ledger.paidAt > SEVEN_DAYS_MS) {
      throw new Error(
        "The 7-day money-back window for this payment has passed."
      );
    }

    await paystackRequest("/refund", {
      method: "POST",
      body: { transaction: args.reference },
    });

    const result = await ctx.runMutation(
      internal.paystackInternal.applyRefundProcessed,
      { reference: args.reference }
    );

    return {
      ok: true,
      message: result.updated
        ? "Refund submitted. Your Pro access has ended and Paystack will return the funds to your payment method."
        : "Refund submitted with Paystack. Access will end once it is processed.",
    };
  },
});
