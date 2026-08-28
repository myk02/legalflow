import { describe, expect, it } from "vitest";
import {
  PLAN_AMOUNTS_SUBUNITS,
  addPeriod,
  buildReference,
  resolvePlan,
  toSubunits,
  verifyPaystackSignature,
} from "@convex/lib/paystackLogic";
import { evaluateAccess } from "@convex/accessPolicy";
import type { Doc } from "@convex/_generated/dataModel";

const DAY_MS = 24 * 60 * 60 * 1000;

describe("paystack amounts", () => {
  it("converts KES to subunits", () => {
    expect(toSubunits(1500)).toBe(150000);
    expect(toSubunits(12000)).toBe(1200000);
  });

  it("uses correct plan amounts", () => {
    expect(PLAN_AMOUNTS_SUBUNITS.monthly).toBe(150000);
    expect(PLAN_AMOUNTS_SUBUNITS.yearly).toBe(1200000);
  });
});

describe("buildReference", () => {
  it("strips characters Paystack does not allow", () => {
    const ref = buildReference("user_2AbcDef", Date.now(), "abcd1234");
    expect(ref).toMatch(/^[A-Za-z0-9.\-=]+$/);
    expect(ref).not.toContain("_");
  });

  it("is unique across calls", () => {
    const a = buildReference("user_x", 1_000, "aaa");
    const b = buildReference("user_y", 2_000, "bbb");
    expect(a).not.toBe(b);
  });
});

describe("addPeriod", () => {
  it("adds one calendar month", () => {
    const jan15 = Date.UTC(2026, 0, 15, 10, 30);
    expect(addPeriod(jan15, "monthly")).toBe(Date.UTC(2026, 1, 15, 10, 30));
  });

  it("clamps to end of shorter months (Jan 31 -> Feb 28)", () => {
    const jan31 = Date.UTC(2025, 0, 31);
    expect(addPeriod(jan31, "monthly")).toBe(Date.UTC(2025, 1, 28));
  });

  it("handles leap years (Feb 29 -> Mar 29 next year cycle stays valid)", () => {
    const feb29 = Date.UTC(2024, 1, 29);
    expect(addPeriod(feb29, "monthly")).toBe(Date.UTC(2024, 2, 29));
  });

  it("adds one year keeping month and day", () => {
    const mar10 = Date.UTC(2026, 2, 10, 8, 0);
    expect(addPeriod(mar10, "yearly")).toBe(Date.UTC(2027, 2, 10, 8, 0));
  });
});

describe("resolvePlan", () => {
  const codes = { monthly: "PLN_monthly123", yearly: "PLN_yearly456" };

  it("resolves by configured plan code", () => {
    expect(
      resolvePlan(
        { amount: 150000, currency: "KES", plan: { plan_code: "PLN_monthly123" } },
        codes
      )
    ).toBe("monthly");
    expect(
      resolvePlan(
        { amount: 1200000, currency: "KES", plan: { plan_code: "PLN_yearly456" } },
        codes
      )
    ).toBe("yearly");
  });

  it("falls back to metadata when amount matches", () => {
    expect(
      resolvePlan({ amount: 1200000, currency: "KES", metadata: { plan: "yearly" } }, codes)
    ).toBe("yearly");
  });

  it("rejects amount-only transactions without plan code or metadata", () => {
    expect(resolvePlan({ amount: 150000, currency: "KES" }, codes)).toBeNull();
    expect(resolvePlan({ amount: 1200000, currency: "KES" }, codes)).toBeNull();
  });

  it("rejects metadata whose amount does not match the claimed plan", () => {
    expect(
      resolvePlan({ amount: 999999, currency: "KES", metadata: { plan: "yearly" } }, codes)
    ).toBeNull();
  });

  it("rejects wrong currency or unknown amounts", () => {
    expect(resolvePlan({ amount: 150000, currency: "NGN" }, codes)).toBeNull();
    expect(resolvePlan({ amount: 999999, currency: "KES" }, codes)).toBeNull();
  });
});

describe("verifyPaystackSignature (HMAC-SHA512 hex of raw body)", () => {
  const secret = "sk_test_secret_key";
  const body = JSON.stringify({ event: "charge.success", data: { reference: "ref-1" } });

  async function sign(payload: string, key: string): Promise<string> {
    const cryptoKey = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(key),
      { name: "HMAC", hash: "SHA-512" },
      false,
      ["sign"]
    );
    const mac = await crypto.subtle.sign("HMAC", cryptoKey, new TextEncoder().encode(payload));
    return Array.from(new Uint8Array(mac))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  it("accepts a valid signature", async () => {
    const signature = await sign(body, secret);
    await expect(verifyPaystackSignature(secret, body, signature)).resolves.toBe(true);
  });

  it("is case-insensitive on header casing", async () => {
    const signature = await sign(body, secret);
    await expect(verifyPaystackSignature(secret, body, signature.toUpperCase())).resolves.toBe(true);
  });

  it("rejects a tampered body", async () => {
    const signature = await sign(body, secret);
    await expect(
      verifyPaystackSignature(secret, body + " ", signature)
    ).resolves.toBe(false);
  });

  it("rejects a signature made with the wrong key", async () => {
    const signature = await sign(body, "sk_other_key");
    await expect(verifyPaystackSignature(secret, body, signature)).resolves.toBe(false);
  });

  it("rejects a missing header", async () => {
    await expect(verifyPaystackSignature(secret, body, null)).resolves.toBe(false);
  });
});

function makeUser(overrides: Partial<Doc<"users">> = {}): Doc<"users"> {
  const now = Date.now();
  return {
    _id: "__test__" as unknown as Doc<"users">["_id"],
    _creationTime: now,
    clerkId: "user_test",
    email: "test@example.com",
    name: "Test User",
    trialStartDate: now - 20 * DAY_MS,
    trialEndDate: now - 6 * DAY_MS,
    trialStatus: "active",
    subscriptionStatus: undefined,
    gracePeriodDays: 3,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  } as Doc<"users">;
}

describe("evaluateAccess subscription expiry", () => {
  it("grants access while a subscription period is still running", () => {
    const user = makeUser({
      subscriptionStatus: "active",
      subscriptionEndDate: Date.now() + DAY_MS,
      trialStatus: "converted",
    });
    const decision = evaluateAccess(user);
    expect(decision.hasAccess).toBe(true);
    expect(decision.reason).toBe("subscribed");
  });

  it("denies access once the paid period has elapsed without renewal", () => {
    const user = makeUser({
      subscriptionStatus: "active",
      subscriptionEndDate: Date.now() - 60 * 1000,
      trialStatus: "converted",
    });
    const decision = evaluateAccess(user);
    expect(decision.hasAccess).toBe(false);
    expect(decision.reason).toBe("access_denied");
  });

  it("keeps legacy subscribers without an end date active until cancelled", () => {
    const user = makeUser({
      subscriptionStatus: "active",
      subscriptionEndDate: undefined,
      trialStatus: "converted",
    });
    const decision = evaluateAccess(user);
    expect(decision.hasAccess).toBe(true);
  });

  it("keeps access until the end of the paid period when cancelled (cancel-at-period-end)", () => {
    const user = makeUser({
      subscriptionStatus: "cancelled",
      subscriptionEndDate: Date.now() + DAY_MS,
      trialStatus: "converted",
    });
    const decision = evaluateAccess(user);
    expect(decision.hasAccess).toBe(true);
    expect(decision.reason).toBe("subscribed");
  });

  it("denies access once a cancelled subscription's paid period has elapsed", () => {
    const user = makeUser({
      subscriptionStatus: "cancelled",
      subscriptionEndDate: Date.now() - 60 * 1000,
      trialStatus: "converted",
    });
    const decision = evaluateAccess(user);
    expect(decision.hasAccess).toBe(false);
    expect(decision.reason).toBe("access_denied");
  });
});
