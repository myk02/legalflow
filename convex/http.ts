/**
 * Clerk webhook endpoint: server-side user sync.
 *
 * Setup (one time):
 *   1. Clerk Dashboard → Webhooks → Add endpoint
 *      URL: https://descriptive-trout-775.convex.site/clerk-webhook
 *      Events: user.created, user.updated
 *   2. Copy the signing secret (whsec_...) and run:
 *        npx convex env set CLERK_WEBHOOK_SECRET whsec_xxx
 *
 * Until the secret is set, the endpoint rejects requests instead of
 * accepting unverified payloads. Signature verification uses the Web Crypto
 * API (svix-compatible HMAC-SHA256).
 */

import { httpAction } from "./_generated/server";
import { httpRouter } from "convex/server";
import { internal } from "./_generated/api";
import {
  verifyPaystackSignature,
  resolvePlan,
  isValidPlanCode,
} from "./lib/paystackLogic";

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function verifySvixSignature(
  secret: string,
  id: string | null,
  timestamp: string | null,
  signatureHeader: string | null,
  body: string
): Promise<boolean> {
  if (!id || !timestamp || !signatureHeader) return false;

  // Reject replays older than 5 minutes.
  const age = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!Number.isFinite(age) || age > 300) return false;

  // Decode base64 secret if it is base64-encoded; svix accepts both forms.
  let keyBytes = new TextEncoder().encode(secret.replace(/^whsec_/, ""));
  const raw = secret.replace(/^whsec_/, "");
  try {
    const decoded = atob(raw);
    if (decoded.length >= 16) {
      keyBytes = new Uint8Array(decoded.length);
      for (let i = 0; i < decoded.length; i++) keyBytes[i] = decoded.charCodeAt(i);
    }
  } catch {
    // Not valid base64 — use raw string bytes.
  }

  const importedKey = await crypto.subtle.importKey(
    "raw",
    keyBytes,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const signedContent = `${id}.${timestamp}.${body}`;
  const mac = await crypto.subtle.sign("HMAC", importedKey, new TextEncoder().encode(signedContent));
  const expected = new Uint8Array(mac);

  // signatureHeader format: "v1,<base64sig> v1,<base64sig> ..."
  const provided = signatureHeader
    .split(" ")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => part.split(",")[1])
    .filter(Boolean);

  for (const sig of provided) {
    try {
      const binary = atob(sig);
      const candidate = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) candidate[i] = binary.charCodeAt(i);
      if (constantTimeEqual(candidate, expected)) return true;
    } catch {
      continue;
    }
  }
  return false;
}

export const clerkWebhook = httpAction(async (ctx, request) => {
  const secret = process.env.CLERK_WEBHOOK_SECRET;
  if (!secret) {
    console.warn("CLERK_WEBHOOK_SECRET is not configured; ignoring webhook.");
    return new Response("Webhook not configured", { status: 503 });
  }

  const body = await request.text();
  const ok = await verifySvixSignature(
    secret,
    request.headers.get("svix-id"),
    request.headers.get("svix-timestamp"),
    request.headers.get("svix-signature"),
    body
  );
  if (!ok) {
    return new Response("Invalid signature", { status: 401 });
  }

  let event: { type?: string; data?: Record<string, unknown> };
  try {
    event = JSON.parse(body);
  } catch {
    return new Response("Bad payload", { status: 400 });
  }

  const data = event.data ?? {};
  const clerkId = typeof data.id === "string" ? data.id : undefined;

  // user.deleted payloads only carry the user id — no email/name fields.
  if (event.type === "user.deleted") {
    if (!clerkId) return new Response("Missing user id", { status: 400 });
    await ctx.runMutation(internal.usersSync.deactivateClerkUser, { clerkId });
    return new Response(null, { status: 200 });
  }

  if (!clerkId) return new Response("Missing user id", { status: 400 });

  const emails = Array.isArray(data.email_addresses)
    ? (data.email_addresses as Array<Record<string, unknown>>)
    : [];
  const primaryEmailObj =
    emails.find((e) => e.id === data.primary_email_address_id) ?? emails[0];
  const email =
    (primaryEmailObj?.email_address as string | undefined) ??
    (typeof data.email === "string" ? data.email : undefined);

  const nameParts = [data.first_name, data.last_name].filter(
    (p): p is string => typeof p === "string" && p.length > 0
  );
  const name =
    nameParts.join(" ") ||
    (typeof data.username === "string" ? data.username : undefined) ||
    email ||
    "New User";

  switch (event.type) {
    case "user.created":
    case "user.updated":
      if (email) {
        await ctx.runMutation(internal.usersSync.upsertClerkUser, {
          clerkId,
          email,
          name,
        });
      }
      break;
    default:
      break;
  }

  return new Response(null, { status: 200 });
});

/**
 * Paystack webhook endpoint.
 *
 * Setup (one time):
 *   1. Paystack Dashboard → Settings → API Keys & Webhooks → Webhook URL:
 *        https://<your-deployment>.convex.site/paystack-webhook
 *   2. Set the secret key in Convex:
 *        npx convex env set PAYSTACK_SECRET_KEY sk_live_xxx
 *
 * Security: the `x-paystack-signature` header is an HMAC-SHA512 hex digest of
 * the raw request body signed with the secret key (per Paystack docs).
 */
export const paystackWebhook = httpAction(async (ctx, request) => {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) {
    console.warn("PAYSTACK_SECRET_KEY is not configured; ignoring webhook.");
    return new Response("Webhook not configured", { status: 503 });
  }

  const rawBody = await request.text();
  const signature = request.headers.get("x-paystack-signature");
  const ok = await verifyPaystackSignature(secret, rawBody, signature);
  if (!ok) {
    return new Response("Invalid signature", { status: 401 });
  }

  let event: {
    event?: string;
    data?: {
      reference?: string;
      amount?: number;
      currency?: string;
      channel?: string;
      paid_at?: string;
      customer?: { customer_code?: string; email?: string };
      metadata?: Record<string, unknown> | null;
      plan?: { plan_code?: string; interval?: string } | null;
      subscription_code?: string;
    };
  };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return new Response("Bad payload", { status: 400 });
  }

  const data = event.data;

  // Subscription lifecycle events beyond successful charges.
  if (event.event === "subscription.disable") {
    await ctx.runMutation(internal.paystackInternal.markSubscriptionDisabled, {
      customerCode: data?.customer?.customer_code,
      email: data?.customer?.email,
      subscriptionCode: data?.subscription_code,
    });
    return new Response(null, { status: 200 });
  }
  if (
    event.event === "refund.processed" ||
    event.event === "refund.failed" ||
    event.event === "refund.pending"
  ) {
    const refundRef =
      (data as { transaction?: { reference?: string } } | undefined)?.transaction
        ?.reference ?? data?.reference;
    if (event.event === "refund.processed" && refundRef) {
      await ctx.runMutation(internal.paystackInternal.applyRefundProcessed, {
        reference: refundRef,
        amountSubunits: data?.amount,
      });
    } else {
      await ctx.runMutation(internal.paystackInternal.logPaystackEvent, {
        event: event.event,
        reference: refundRef ?? data?.reference,
        customerCode: data?.customer?.customer_code,
        email: data?.customer?.email,
        amount: data?.amount,
      });
    }
    return new Response(null, { status: 200 });
  }
  if (event.event === "charge.failure") {
    await ctx.runMutation(internal.paystackInternal.logPaystackEvent, {
      event: event.event,
      reference: data?.reference,
      customerCode: data?.customer?.customer_code,
      email: data?.customer?.email,
      amount: data?.amount,
    });
    return new Response(null, { status: 200 });
  }

  // Only successful charges extend subscriptions or settle invoices.
  // Auto-renewals (card subscriptions) and manual repeat payments both
  // arrive as charge.success.
  const reference = data?.reference;
  if (event.event !== "charge.success" || !data || !reference) {
    return new Response(null, { status: 200 });
  }

  // Client-invoice payments carry metadata.kind === "invoice" and no plan.
  const invoiceMeta = (data.metadata ?? {}) as { kind?: unknown; publicToken?: unknown };
  if (invoiceMeta.kind === "invoice") {
    try {
      await ctx.runMutation(internal.invoicePaymentsInternal.applySuccessfulInvoicePayment, {
        reference,
        amountSubunits: data.amount ?? -1,
        currency: data.currency ?? "",
        channel: data.channel,
        paidAt: data.paid_at ? Date.parse(data.paid_at) : Date.now(),
        publicToken:
          typeof invoiceMeta.publicToken === "string" ? invoiceMeta.publicToken : "",
        payerEmail: data.customer?.email,
        source: "webhook",
      });
    } catch (error) {
      console.error("paystack webhook: invoice payment processing failed:", error);
      return new Response("Processing error", { status: 500 });
    }
    return new Response(null, { status: 200 });
  }

  const plan = resolvePlan(
    {
      amount: data.amount ?? -1,
      currency: data.currency ?? "",
      plan: data.plan ?? null,
      metadata: data.metadata ?? null,
    },
    {
      monthly: isValidPlanCode(process.env.PAYSTACK_MONTHLY_PLAN_CODE)
        ? process.env.PAYSTACK_MONTHLY_PLAN_CODE
        : undefined,
      yearly: isValidPlanCode(process.env.PAYSTACK_YEARLY_PLAN_CODE)
        ? process.env.PAYSTACK_YEARLY_PLAN_CODE
        : undefined,
    }
  );

  // Not one of our subscription payments (e.g. another product on the same
  // Paystack account) — acknowledge and ignore.
  if (!plan) {
    console.warn("paystack webhook: unrecognised payment, ignoring", reference);
    return new Response(null, { status: 200 });
  }

  try {
    await ctx.runMutation(internal.paystackInternal.applySuccessfulPayment, {
      reference,
      plan,
      amount: data.amount ?? -1,
      currency: data.currency ?? "",
      clerkId:
        typeof data.metadata?.clerkId === "string" ? data.metadata.clerkId : undefined,
      email: data.customer?.email,
      customerCode: data.customer?.customer_code,
      channel: data.channel,
      paidAt: data.paid_at ? Date.parse(data.paid_at) : Date.now(),
      source: "webhook",
    });
  } catch (error) {
    console.error("paystack webhook processing failed:", error);
    // 500 so Paystack retries; applySuccessfulPayment is idempotent.
    return new Response("Processing error", { status: 500 });
  }

  return new Response(null, { status: 200 });
});

const http = httpRouter();

http.route({
  path: "/clerk-webhook",
  method: "POST",
  handler: clerkWebhook,
});

http.route({
  path: "/paystack-webhook",
  method: "POST",
  handler: paystackWebhook,
});

export default http;
