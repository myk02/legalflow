import { Doc } from "./_generated/dataModel";

export type AccessReason =
  | "subscribed"
  | "trial_active"
  | "grace_period"
  | "user_not_found"
  | "access_denied";

export interface AccessDecision {
  hasAccess: boolean;
  reason: AccessReason;
  isTrialActive: boolean;
  hasActiveSubscription: boolean;
  inGracePeriod: boolean;
  trialEndDate: number | null;
  gracePeriodEndDate: number | null;
}

/**
 * Single source of truth for staff access rules.
 * Policy:
 * - Access is allowed if subscription is active OR trial is active OR within grace period.
 * - Grace period length comes from user.gracePeriodDays.
 */
const TRIAL_DURATION_MS = 14 * 24 * 60 * 60 * 1000;

function getEffectiveTrialEndDate(user: Doc<"users">): number {
  // Enforce a strict 14-day trial even if legacy records have a longer trialEndDate.
  // This prevents UI countdown and access rules from granting >14 days.
  return Math.min(user.trialEndDate, user.trialStartDate + TRIAL_DURATION_MS);
}

export function evaluateAccess(user: Doc<"users"> | null, nowMs: number = Date.now()): AccessDecision {
  if (!user) {
    return {
      hasAccess: false,
      reason: "user_not_found",
      isTrialActive: false,
      hasActiveSubscription: false,
      inGracePeriod: false,
      trialEndDate: null,
      gracePeriodEndDate: null,
    };
  }

  // A subscription is only active until its paid period ends; when it
  // elapses without a successful renewal, the user must pay again.
  // A "cancelled" subscription keeps access until the end of the paid period
  // (cancel-at-period-end), then access lapses unless they resubscribe.
  const isPaidStatus =
    user.subscriptionStatus === "active" || user.subscriptionStatus === "cancelled";
  const hasActiveSubscription =
    isPaidStatus && (!user.subscriptionEndDate || nowMs <= user.subscriptionEndDate);
  const effectiveTrialEndDate = getEffectiveTrialEndDate(user);
  const isTrialActive = nowMs <= effectiveTrialEndDate;

  const graceMs = (user.gracePeriodDays ?? 0) * 24 * 60 * 60 * 1000;
  const gracePeriodEndDate = effectiveTrialEndDate + graceMs;
  const inGracePeriod = !isTrialActive && graceMs > 0 && nowMs <= gracePeriodEndDate;

  const hasAccess = hasActiveSubscription || isTrialActive || inGracePeriod;

  const reason: AccessReason = hasAccess
    ? hasActiveSubscription
      ? "subscribed"
      : isTrialActive
        ? "trial_active"
        : "grace_period"
    : "access_denied";

  return {
    hasAccess,
    reason,
    isTrialActive,
    hasActiveSubscription,
    inGracePeriod,
    trialEndDate: effectiveTrialEndDate,
    gracePeriodEndDate,
  };
}
