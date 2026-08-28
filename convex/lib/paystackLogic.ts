/**
 * Pure Paystack subscription helpers shared by Convex functions and tests.
 *
 * Pricing: LegalFlow Pro — KES 1,500/month or KES 12,000/year (Kenyan Shilling).
 * Paystack amounts are integers in the currency subunit (KES -> cents, x100).
 */

export type PaystackPlan = "monthly" | "yearly";

export const PAYSTACK_CURRENCY = "KES";

export const MONTHLY_PRICE_KES = 1500;
export const YEARLY_PRICE_KES = 12000;

export const PLAN_PRICES_KES: Record<PaystackPlan, number> = {
  monthly: MONTHLY_PRICE_KES,
  yearly: YEARLY_PRICE_KES,
};

/** Amounts in subunits (cents) as required by the Paystack API. */
export const PLAN_AMOUNTS_SUBUNITS: Record<PaystackPlan, number> = {
  monthly: MONTHLY_PRICE_KES * 100,
  yearly: YEARLY_PRICE_KES * 100,
};

const REFERENCE_ALLOWED = /^[A-Za-z0-9.\-=]+$/;

/**
 * Build a unique transaction reference.
 * Paystack only allows `-`, `.`, `=` and alphanumeric characters.
 */
export function buildReference(clerkId: string, nowMs: number, random: string): string {
  const raw = `${clerkId}-${nowMs}-${random}`;
  const cleaned = raw.replace(/[^A-Za-z0-9.\-=]/g, "-").slice(0, 100);
  return REFERENCE_ALLOWED.test(cleaned) && cleaned.length > 0 ? cleaned : `ref-${nowMs}-${random}`;
}

/** Convert KES to Paystack subunits. */
export function toSubunits(amountKes: number): number {
  return Math.round(amountKes * 100);
}

function daysInUtcMonth(year: number, monthIndex: number): number {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

/**
 * Add one billing period to a timestamp using calendar semantics
 * (UTC). Clamps to the last valid day when the target month is shorter,
 * e.g. Jan 31 + monthly -> Feb 28/29.
 */
export function addPeriod(fromMs: number, plan: PaystackPlan): number {
  const d = new Date(fromMs);
  const timeOfDay = Date.UTC(
    1970,
    0,
    1,
    d.getUTCHours(),
    d.getUTCMinutes(),
    d.getUTCSeconds(),
    d.getUTCMilliseconds()
  );

  if (plan === "yearly") {
    const year = d.getUTCFullYear() + 1;
    const month = d.getUTCMonth();
    const day = Math.min(d.getUTCDate(), daysInUtcMonth(year, month));
    return Date.UTC(year, month, day) + timeOfDay;
  }

  const totalMonth = d.getUTCMonth() + 1;
  const year = d.getUTCFullYear() + Math.floor(totalMonth / 12);
  const month = totalMonth % 12;
  const day = Math.min(d.getUTCDate(), daysInUtcMonth(year, month));
  return Date.UTC(year, month, day) + timeOfDay;
}

/** Constant-time string comparison. */
export function constantTimeEqualStrings(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function bytesToHex(bytes: Uint8Array): string {
  let hex = "";
  for (let i = 0; i < bytes.length; i++) hex += bytes[i].toString(16).padStart(2, "0");
  return hex;
}

/**
 * Verify the `x-paystack-signature` header: HMAC-SHA512 hex digest of the raw
 * request body, signed with the merchant secret key (per Paystack docs).
 */
export async function verifyPaystackSignature(
  secretKey: string,
  rawBody: string,
  signatureHeader: string | null | undefined
): Promise<boolean> {
  if (!secretKey || !signatureHeader) return false;

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secretKey),
    { name: "HMAC", hash: "SHA-512" },
    false,
    ["sign"]
  );
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(rawBody));
  const expected = bytesToHex(new Uint8Array(mac));

  return constantTimeEqualStrings(expected, signatureHeader.trim().toLowerCase());
}

/** Validate a Paystack plan code shape (PLN_xxxxxxxx). */
export function isValidPlanCode(code: string | undefined | null): code is string {
  return typeof code === "string" && /^PLN_[A-Za-z0-9]+$/.test(code);
}

export interface PaystackTxLike {
  amount: number;
  currency: string;
  plan?: { plan_code?: string } | null;
  metadata?: Record<string, unknown> | null;
}

/**
 * Determine which LegalFlow plan a verified transaction paid for.
 *
 * Attribution priority: configured plan code -> transaction metadata.
 * Both require the amount to match the plan exactly. There is deliberately
 * NO amount-only fallback: any other product charging KES 1,500/12,000 on
 * the same Paystack account must not be able to extend subscriptions.
 * Returns null when the transaction cannot be attributed to one of our plans.
 */
export function resolvePlan(
  tx: PaystackTxLike,
  planCodes: { monthly?: string; yearly?: string }
): PaystackPlan | null {
  if (tx.currency !== PAYSTACK_CURRENCY) return null;

  const txPlanCode = tx.plan?.plan_code;
  if (txPlanCode && isValidPlanCode(txPlanCode)) {
    // A configured plan code is unguessable server-side state, so it alone
    // attributes the transaction (also keeps working if pricing changes).
    if (txPlanCode === planCodes.monthly) return "monthly";
    if (txPlanCode === planCodes.yearly) return "yearly";
  }

  const metaPlan = tx.metadata?.plan;
  if (
    typeof metaPlan === "string" &&
    (metaPlan === "monthly" || metaPlan === "yearly") &&
    PLAN_AMOUNTS_SUBUNITS[metaPlan] === tx.amount
  ) {
    return metaPlan;
  }

  return null;
}
