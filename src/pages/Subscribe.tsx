import { useEffect, useState } from "react";
import { getDisplayDaysRemainingFromMs } from "@/lib/trialTime";
import { useAuth } from "@clerk/clerk-react";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Check,
  Clock,
  ArrowLeft,
  Lock,
  RefreshCw,
  ShieldCheck,
  AlertTriangle,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";
import { motion, MotionConfig, type Variants } from "framer-motion";
import { usePersistentTrialTimer } from "@/hooks/usePersistentTrialTimer";
import {
  usePaystackCheckout,
  type SubscriptionPlan,
  type PaymentMethod,
} from "@/hooks/usePaystackCheckout";
import { CardBrandLogos, MpesaLogo } from "@/components/ui/paymentLogos";

const FEATURES = [
  "Unlimited matters & clients",
  "Time tracking & invoicing",
  "Document management",
  "Client portal access",
  "Team collaboration",
  "AI email drafting",
];

const PLANS: Record<
  SubscriptionPlan,
  { label: string; price: string; period: string }
> = {
  monthly: {
    label: "Monthly",
    price: "KES 1,500",
    period: "/month",
  },
  yearly: {
    label: "Annual",
    price: "KES 12,000",
    period: "/year · ≈ KES 1,000/mo",
  },
};

/** Approximate next renewal date for the billing disclosure (clamped to month length). */
function renewalHintDate(monthsAhead: number): string {
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth() + monthsAhead, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(now.getDate(), lastDay));
  return target.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

const containerVariants: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.07, delayChildren: 0.08 },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: [0.21, 0.47, 0.32, 0.98] },
  },
};

const SELECTED_CARD =
  "border-[var(--color-accent)] bg-[var(--color-surface)] ring-2 ring-[var(--color-accent)] shadow-[0_12px_44px_-14px_color-mix(in_srgb,var(--color-accent)_60%,transparent)]";

const IDLE_CARD =
  "border-[var(--color-border)] bg-[var(--color-surface)] opacity-90 hover:opacity-100 hover:-translate-y-0.5 hover:border-[color-mix(in_srgb,var(--color-accent)_45%,var(--color-border))] hover:shadow-md";

function RadioDot({ active }: { active: boolean }) {
  return (
    <span
      className={`relative mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border-2 transition-all duration-200 ${
        active
          ? "border-[var(--color-accent)] bg-[var(--color-accent)] shadow-[0_0_0_3px_var(--color-accent-subtle)]"
          : "border-[var(--color-border)] bg-transparent"
      }`}
    >
      {active && <Check className="h-2.5 w-2.5 text-white" strokeWidth={3.5} />}
    </span>
  );
}

export default function Subscribe() {
  const { userId } = useAuth();
  const [plan, setPlan] = useState<SubscriptionPlan>("yearly");
  const [method, setMethod] = useState<PaymentMethod>("card");
  const {
    start,
    pendingPlan,
    pendingMethod,
    isConfirming,
    error,
    setError,
    config,
    isConfiguring,
  } = usePaystackCheckout();
  const { countdown, setTrialEndDate, hasStoredTrial } = usePersistentTrialTimer();

  const trialStatus = useQuery(
    api.trial.getTrialStatus,
    userId ? { clerkId: userId } : "skip"
  );

  // Sync server trial end date to localStorage
  useEffect(() => {
    if (trialStatus?.trialEndDate) {
      setTrialEndDate(trialStatus.trialEndDate);
    }
  }, [trialStatus?.trialEndDate, setTrialEndDate]);

  const daysRemaining = hasStoredTrial
    ? getDisplayDaysRemainingFromMs(countdown.timeRemainingMs)
    : trialStatus?.timeRemainingMs !== undefined
      ? getDisplayDaysRemainingFromMs(trialStatus.timeRemainingMs)
      : trialStatus?.days !== undefined
        ? Math.max(trialStatus.days, 0)
        : 0;

  const isProcessing = pendingPlan !== null || isConfirming;
  const selected = PLANS[plan];
  const payDisabled = isConfiguring || !config?.publicKey || isProcessing;
  const isAlreadySubscribed = trialStatus?.hasActiveSubscription === true;
  const billingNote =
    method === "card"
      ? `Your card is charged ${selected.price} automatically every ${
          plan === "yearly" ? "year" : "month"
        } until cancelled`
      : plan === "yearly"
        ? `One-time payment — we'll remind you before it expires on ${renewalHintDate(12)}`
        : `One-time payment — we'll remind you before it expires on ${renewalHintDate(1)}`;
  const subscriptionEndLabel = trialStatus?.subscriptionEndDate
    ? new Date(trialStatus.subscriptionEndDate).toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : null;

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen overflow-hidden bg-[var(--color-bg)]">
        {/* Ambient background */}
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute inset-x-0 top-0 h-[480px] bg-[radial-gradient(ellipse_75%_55%_at_50%_-12%,color-mix(in_srgb,var(--color-accent)_20%,transparent),transparent_72%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(color-mix(in_srgb,var(--color-text-secondary)_16%,transparent)_1px,transparent_1px)] [background-size:22px_22px] opacity-50 [mask-image:radial-gradient(ellipse_58%_42%_at_50%_0%,#000_50%,transparent_100%)]" />
        </div>

        {/* Top bar */}
        <div className="sticky top-0 z-10 border-b border-[var(--color-border)] bg-[color-mix(in_srgb,var(--color-surface)_82%,transparent)] backdrop-blur-xl">
          <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="-ml-2 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg)]"
            >
              <Link to="/">
                <ArrowLeft className="h-4 w-4 mr-1.5" />
                Back
              </Link>
            </Button>

            {daysRemaining > 0 && !isAlreadySubscribed && (
              <Badge
                variant="outline"
                className="rounded-full border-amber-500/30 text-amber-600 dark:text-amber-400 bg-amber-500/10 backdrop-blur-sm"
              >
                <Clock className="h-3 w-3 mr-1" />
                {daysRemaining}d left in trial
              </Badge>
            )}
          </div>
          <div className="h-px bg-[linear-gradient(90deg,transparent,color-mix(in_srgb,var(--color-accent)_60%,transparent),transparent)]" />
        </div>

        <main className="relative mx-auto max-w-lg px-4 pb-16 pt-12">
          {isAlreadySubscribed ? (
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.21, 0.47, 0.32, 0.98] }}
              className="relative overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-9 text-center shadow-[0_24px_70px_-28px_color-mix(in_srgb,var(--color-accent)_45%,transparent)]"
            >
              <div
                aria-hidden
                className="absolute inset-x-0 top-0 h-1 bg-[linear-gradient(90deg,transparent,var(--color-accent),transparent)]"
              />
              <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/10 ring-1 ring-emerald-500/25">
                <Check className="h-7 w-7 text-emerald-500" strokeWidth={2.5} />
              </div>
              <h1 className="font-serif text-xl font-bold text-[var(--color-text-primary)]">
                You're on LegalFlow Pro
              </h1>
              <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
                {trialStatus?.subscriptionPlan === "yearly" ? "Annual" : "Monthly"} plan ·{" "}
                {trialStatus?.subscriptionStatus === "cancelled"
                  ? `access until ${subscriptionEndLabel ?? "period end"}`
                  : subscriptionEndLabel
                    ? `renews ${subscriptionEndLabel}`
                    : "renews automatically"}
                .
              </p>
              <Button
                asChild
                className="mt-7 h-11 w-full rounded-xl bg-[linear-gradient(135deg,#D9BE6B,#C8A951)] font-semibold text-black shadow-[0_10px_32px_-10px_rgba(200,169,81,0.6)] transition-all hover:brightness-105 active:scale-[0.99]"
              >
                <Link to="/">Go to dashboard</Link>
              </Button>
            </motion.div>
          ) : (
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="show"
            >
              {/* Hero */}
              <motion.div variants={itemVariants} className="mb-10 text-center">
                <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-2xl border border-[color-mix(in_srgb,var(--color-accent)_35%,var(--color-border))] bg-[var(--color-accent-subtle)] shadow-[0_8px_28px_-10px_color-mix(in_srgb,var(--color-accent)_55%,transparent)]">
                  <Sparkles className="h-5 w-5 text-[var(--color-accent)]" />
                </div>
                <h1 className="font-serif text-[34px] font-bold leading-tight tracking-tight text-[var(--color-text-primary)]">
                  Upgrade to Pro
                </h1>
                <p className="mt-2.5 text-[15px] text-[var(--color-text-secondary)]">
                  One plan, everything included.
                </p>
                <div className="mx-auto mt-6 flex w-24 items-center gap-1.5">
                  <span className="h-px flex-1 bg-[linear-gradient(90deg,transparent,var(--color-accent))]" />
                  <span className="h-1.5 w-1.5 rotate-45 bg-[var(--color-accent)]" />
                  <span className="h-px flex-1 bg-[linear-gradient(270deg,transparent,var(--color-accent))]" />
                </div>
              </motion.div>

              {/* Plan picker */}
              <motion.div variants={itemVariants} className="mb-5">
                <div className="grid grid-cols-2 gap-3">
                  {(Object.keys(PLANS) as SubscriptionPlan[]).map((key) => {
                    const p = PLANS[key];
                    const active = plan === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        disabled={isProcessing}
                        onClick={() => {
                          setPlan(key);
                          setError(null);
                        }}
                        aria-pressed={active}
                        className={`group relative rounded-2xl border p-4 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-bg)] ${
                          active
                            ? `${SELECTED_CARD} scale-[1.02]`
                            : IDLE_CARD
                        }`}
                      >
                        {key === "yearly" && (
                          <span className="absolute -top-2.5 right-3 rounded-full bg-[linear-gradient(135deg,#34d399,#10b981)] px-2 py-0.5 text-[10px] font-semibold text-white shadow-[0_4px_14px_-4px_rgba(16,185,129,0.7)]">
                            Save 33%
                          </span>
                        )}
                        <span className="flex items-start gap-2.5">
                          <RadioDot active={active} />
                          <span>
                            <span className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--color-text-secondary)]">
                              {p.label}
                            </span>
                            <span className="mt-1.5 block text-[26px] font-bold leading-none tracking-tight tabular-nums text-[var(--color-text-primary)]">
                              {p.price}
                            </span>
                            <span className="mt-1 block text-xs text-[var(--color-text-secondary)]">
                              {p.period}
                            </span>
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </motion.div>

              {/* Payment method */}
              <motion.div variants={itemVariants} className="mb-5">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--color-text-secondary)]">
                  Pay with
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => {
                      setMethod("card");
                      setError(null);
                    }}
                    aria-pressed={method === "card"}
                    className={`group flex items-center gap-3 rounded-2xl border p-3 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-bg)] ${
                      method === "card" ? `${SELECTED_CARD} scale-[1.02]` : IDLE_CARD
                    }`}
                  >
                    <CardBrandLogos />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-[var(--color-text-primary)]">
                        Card
                      </span>
                      <span className="block text-[11px] text-[var(--color-text-secondary)]">
                        Auto-renews
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => {
                      setMethod("mpesa");
                      setError(null);
                    }}
                    aria-pressed={method === "mpesa"}
                    className={`group flex items-center gap-3 rounded-2xl border p-3 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-bg)] ${
                      method === "mpesa" ? `${SELECTED_CARD} scale-[1.02]` : IDLE_CARD
                    }`}
                  >
                    <MpesaLogo />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-[var(--color-text-primary)]">
                        M-PESA
                      </span>
                      <span className="block text-[11px] text-[var(--color-text-secondary)]">
                        Pay via STK push
                      </span>
                    </span>
                  </button>
                </div>
              </motion.div>

              {/* Features */}
              <motion.div
                variants={itemVariants}
                className="mb-6 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-sm"
              >
                <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
                  {FEATURES.map((feature) => (
                    <div
                      key={feature}
                      className="flex items-center gap-2.5 text-sm text-[var(--color-text-primary)]"
                    >
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-accent-subtle)]">
                        <Check
                          className="h-3 w-3 text-[var(--color-accent)]"
                          strokeWidth={3}
                        />
                      </span>
                      <span>{feature}</span>
                    </div>
                  ))}
                </div>
              </motion.div>

              {/* Billing disclosure */}
              <motion.div
                variants={itemVariants}
                className="mb-5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-sm"
              >
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-medium text-[var(--color-text-secondary)]">
                    Due today
                  </span>
                  <span className="text-xl font-bold tabular-nums tracking-tight text-[var(--color-text-primary)]">
                    {selected.price}
                  </span>
                </div>
                <div className="my-3.5 border-t border-dashed border-[var(--color-border)]" />
                <div className="flex items-start justify-between gap-4 text-xs">
                  <span className="shrink-0 font-medium text-[var(--color-text-secondary)]">
                    After payment
                  </span>
                  <span className="text-right leading-relaxed text-[var(--color-text-secondary)]">
                    {billingNote}
                  </span>
                </div>
              </motion.div>

              {/* Checkout */}
              <motion.div variants={itemVariants}>
                <Button
                  size="lg"
                  disabled={payDisabled}
                  onClick={() => void start(plan, method)}
                  className="h-[52px] w-full rounded-xl border-0 bg-[linear-gradient(135deg,#D9BE6B,#C8A951)] text-base font-semibold text-black shadow-[0_12px_38px_-10px_rgba(200,169,81,0.65)] transition-all duration-200 hover:bg-[linear-gradient(135deg,#D9BE6B,#C8A951)] hover:brightness-[1.06] hover:shadow-[0_16px_48px_-10px_rgba(200,169,81,0.75)] active:scale-[0.99]"
                >
                  {isProcessing ? (
                    <>
                      <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                      {isConfirming
                        ? "Activating your subscription…"
                        : pendingMethod === "mpesa"
                          ? "Approve the M-PESA prompt on your phone…"
                          : "Complete payment in Paystack…"}
                    </>
                  ) : payDisabled && isConfiguring ? (
                    <>
                      <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                      Loading checkout…
                    </>
                  ) : (
                    <>
                      <Lock className="mr-2 h-4 w-4" />
                      Pay {selected.price}
                    </>
                  )}
                </Button>
              </motion.div>

              {!isProcessing && (
                <motion.p
                  variants={itemVariants}
                  className="mt-4 flex items-center justify-center gap-1.5 text-xs text-[var(--color-text-secondary)]"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Secured by Paystack · Cancel anytime
                </motion.p>
              )}

              {error && (
                <motion.div
                  variants={itemVariants}
                  className="mt-5 rounded-xl border border-red-500/25 bg-red-500/[0.07] p-4 text-center backdrop-blur-sm"
                >
                  <p className="text-sm font-medium text-red-600 dark:text-red-400">{error}</p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-3 rounded-lg"
                    onClick={() => window.location.reload()}
                  >
                    Try again
                  </Button>
                </motion.div>
              )}

              {config && !config.publicKey && !error && (
                <motion.div
                  variants={itemVariants}
                  className="mt-5 rounded-xl border border-amber-500/25 bg-amber-500/[0.07] p-4 text-center backdrop-blur-sm"
                >
                  <AlertTriangle className="mx-auto mb-2 h-4 w-4 text-amber-600 dark:text-amber-400" />
                  <p className="text-sm text-amber-600 dark:text-amber-400">
                    Online payments are being set up. Please check back shortly or contact support.
                  </p>
                </motion.div>
              )}
            </motion.div>
          )}
        </main>
      </div>
    </MotionConfig>
  );
}
