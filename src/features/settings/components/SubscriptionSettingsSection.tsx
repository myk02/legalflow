/**
 * Subscription & Billing Settings Section
 * Manages user's LegalFlow subscription, Paystack payments, and billing history
 */

import { useState } from "react";
import { useAuth } from "@clerk/clerk-react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { SettingsSectionLayout } from "./SettingsSectionLayout";
import { PaymentMethodsSection } from "./PaymentMethodsSection";
import { useToast } from "@/hooks/use-toast";
import { usePaystackCheckout, type SubscriptionPlan, type PaymentMethod } from "@/hooks/usePaystackCheckout";
import {
  CreditCard,
  Zap,
  Star,
  Clock,
  Check,
  Lock,
  RefreshCw,
  AlertCircle,
  Calendar,
  Download,
  X,
  Loader2,
} from "lucide-react";
import { CardBrandLogos, MpesaLogo } from "@/components/ui/paymentLogos";
import { format } from "date-fns";

const PLAN_OPTIONS: Array<{ id: SubscriptionPlan; label: string; price: string; period: string; note: string }> = [
  {
    id: "monthly",
    label: "Monthly",
    price: "KES 1,500",
    period: "/month",
    note: "Billed every month. Cancel anytime.",
  },
  {
    id: "yearly",
    label: "Annual",
    price: "KES 12,000",
    period: "/year",
    note: "KES 1,000/month equivalent — save KES 6,000.",
  },
];

export const SubscriptionSettingsSection = () => {
  const { toast } = useToast();
  const { userId } = useAuth();

  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [isCanceling, setIsCanceling] = useState(false);
  const [showPayDialog, setShowPayDialog] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan>("yearly");
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>("card");

  const trialStatus = useQuery(
    api.trial.getTrialStatus,
    userId ? { clerkId: userId } : "skip"
  );
  const invoices = useQuery(api.invoices.list);
  const payments = useQuery(api.payments.list);

  const { start, pendingPlan, pendingMethod, isConfirming, error } = usePaystackCheckout();

  const cancelSubscription = useMutation(api.trial.cancelSubscription);

  // Cancel-at-period-end keeps paid access until the end of the billing period.
  const cancelAtPeriodEnd = trialStatus?.subscriptionStatus === "cancelled";
  const isSubscribed =
    (trialStatus?.subscriptionStatus === "active" || cancelAtPeriodEnd) &&
    (!trialStatus?.subscriptionEndDate || trialStatus.subscriptionEndDate > Date.now());
  const isTrialActive = trialStatus?.isTrialActive;
  const daysRemaining = trialStatus?.days ?? 0;
  const isProcessing = pendingPlan !== null || isConfirming;

  const handleCheckout = async () => {
    await start(selectedPlan, selectedMethod);
  };

  const handleCancelSubscription = async () => {
    if (!userId) return;
    setIsCanceling(true);
    try {
      await cancelSubscription({ clerkId: userId });
      toast({
        title: "Subscription cancelled",
        description: "You keep full access until the end of your current billing period.",
      });
      setCancelDialogOpen(false);
      window.location.reload();
    } catch (err) {
      toast({
        title: "Could not cancel subscription",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsCanceling(false);
    }
  };

  const totalPaid = payments
    ? payments.reduce((sum, p) => sum + p.amount, 0)
    : 0;

  const unpaidInvoices = invoices
    ? invoices.filter((inv) => inv.status === "sent" || inv.status === "overdue")
    : [];

  const totalOutstanding = unpaidInvoices.reduce((sum, inv) => sum + inv.total, 0);

  return (
    <SettingsSectionLayout
      title="Subscription & billing"
      description="Manage your LegalFlow subscription plan, payment methods, and billing history."
    >
      {/* Subscription Status Card */}
      <div className="legal-panel legal-panel--static overflow-hidden">
        <div className="legal-panel-header">
          <div>
            <h3 className="text-sm font-semibold" style={{ color: "var(--color-text-primary)" }}>Current plan</h3>
            <p className="text-xs mt-0.5" style={{ color: "var(--color-text-secondary)" }}>
              {isSubscribed
                ? cancelAtPeriodEnd
                  ? "Cancelled — access until period end"
                  : "Active subscription"
                : isTrialActive
                  ? "Free trial"
                  : "No active plan"}
            </p>
          </div>
          {isSubscribed ? (
            <Badge variant="secondary" className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
              <Check className="h-3 w-3 mr-1" />
              Pro
            </Badge>
          ) : isTrialActive ? (
            <Badge variant="outline" className="border-amber-500/30 text-amber-600 dark:text-amber-400 bg-amber-500/10">
              <Clock className="h-3 w-3 mr-1" />
              {daysRemaining}d trial
            </Badge>
          ) : (
            <Badge variant="destructive">
              <AlertCircle className="h-3 w-3 mr-1" />
              Expired
            </Badge>
          )}
        </div>
        <div className="legal-panel-body pt-0">
          <Card className="border-[var(--color-border)] bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-primary)]/90 text-white">
            <CardContent className="p-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-white/15">
                    <Zap className="h-5 w-5 text-amber-400" />
                  </div>
                  <div>
                    <h4 className="text-base font-semibold">LegalFlow Pro</h4>
                    <p className="text-sm text-white/70">
                      {trialStatus?.subscriptionPlan === "yearly"
                        ? "KES 12,000/year"
                        : "KES 1,500/month"}
                    </p>
                  </div>
                </div>
                <Star className="h-5 w-5 text-amber-400" />
              </div>

              {isSubscribed && trialStatus?.subscriptionEndDate && (
                <div className="mt-4 pt-4 border-t border-white/20">
                  <div className="flex items-center gap-3 text-sm text-white/80">
                    <Calendar className="h-4 w-4" />
                    <span>
                      {cancelAtPeriodEnd ? "Access ends" : "Renews"}{" "}
                      {format(new Date(trialStatus.subscriptionEndDate), "MMM d, yyyy")}
                    </span>
                  </div>
                  {trialStatus?.lastPaymentReference && (
                    <div className="mt-2 truncate text-xs font-mono text-white/60">
                      Ref: {trialStatus.lastPaymentReference}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          <div className="mt-4 flex flex-wrap gap-3">
            {!isSubscribed && (
              <Button onClick={() => setShowPayDialog(true)} className="flex-1">
                <CreditCard className="h-4 w-4 mr-2" />
                {isTrialActive ? "Upgrade to Pro" : "Subscribe Now"}
              </Button>
            )}
            {isSubscribed && (
              <Button
                variant="outline"
                onClick={() => setCancelDialogOpen(true)}
                className="text-destructive hover:text-destructive hover:bg-destructive/10"
              >
                <X className="h-4 w-4 mr-2" />
                Cancel Subscription
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Billing Summary */}
      <div className="legal-panel legal-panel--static overflow-hidden">
        <div className="legal-panel-header">
          <h3 className="text-sm font-semibold" style={{ color: "var(--color-text-primary)" }}>Billing summary</h3>
        </div>
        <div className="legal-panel-body pt-0">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-[var(--color-border)] p-3">
              <div className="flex items-center gap-3 mb-2">
                <CreditCard className="h-4 w-4" style={{ color: "var(--color-accent)" }} />
                <p className="text-xs font-medium uppercase tracking-wide" style={{ color: "var(--color-text-secondary)" }}>Total paid</p>
              </div>
              <p className="text-2xl font-bold" style={{ color: "var(--color-text-primary)" }}>
                KES {totalPaid.toLocaleString()}
              </p>
            </div>
            <div className="rounded-lg border border-[var(--color-border)] p-3">
              <div className="flex items-center gap-3 mb-2">
                <AlertCircle className="h-4 w-4" style={{ color: "var(--color-warning)" }} />
                <p className="text-xs font-medium uppercase tracking-wide" style={{ color: "var(--color-text-secondary)" }}>Outstanding</p>
              </div>
              <p className="text-2xl font-bold" style={{ color: "var(--color-text-primary)" }}>
                KES {totalOutstanding.toLocaleString()}
              </p>
            </div>
            <div className="rounded-lg border border-[var(--color-border)] p-3">
              <div className="flex items-center gap-3 mb-2">
                <Download className="h-4 w-4" style={{ color: "var(--color-success)" }} />
                <p className="text-xs font-medium uppercase tracking-wide" style={{ color: "var(--color-text-secondary)" }}>Invoices</p>
              </div>
              <p className="text-2xl font-bold" style={{ color: "var(--color-text-primary)" }}>
                {invoices?.length ?? 0}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Paystack Subscription Dialog */}
      <Dialog open={showPayDialog} onOpenChange={(open) => !isProcessing && setShowPayDialog(open)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Subscribe to LegalFlow Pro</DialogTitle>
            <DialogDescription>
              Upgrade to unlock all features. Paid securely via Paystack (cards &amp; M-Pesa).
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              {PLAN_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  disabled={isProcessing}
                  onClick={() => setSelectedPlan(option.id)}
                  className={`rounded-lg border p-3 text-left transition-colors ${
                    selectedPlan === option.id
                      ? "border-[var(--color-accent)] bg-[var(--color-accent)]/5"
                      : "border-[var(--color-border)] hover:border-[var(--color-accent)]/50"
                  }`}
                >
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-sm font-semibold" style={{ color: "var(--color-text-primary)" }}>
                      {option.label}
                    </span>
                    {selectedPlan === option.id && (
                      <Check className="h-4 w-4 text-[var(--color-accent)]" />
                    )}
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-lg font-bold" style={{ color: "var(--color-text-primary)" }}>
                      {option.price}
                    </span>
                    <span className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
                      {option.period}
                    </span>
                  </div>
                  <p className="mt-1 text-xs" style={{ color: "var(--color-text-secondary)" }}>
                    {option.note}
                  </p>
                </button>
              ))}
            </div>

            {/* Payment method */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setSelectedMethod("card")}
                aria-pressed={selectedMethod === "card"}
                className={`flex items-center gap-3 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                  selectedMethod === "card"
                    ? "border-[var(--color-accent)] bg-[var(--color-accent)]/5 text-[var(--color-text-primary)]"
                    : "border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent)]/50"
                }`}
              >
                <CardBrandLogos size="sm" />
                Card
              </button>
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setSelectedMethod("mpesa")}
                aria-pressed={selectedMethod === "mpesa"}
                className={`flex items-center gap-3 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                  selectedMethod === "mpesa"
                    ? "border-emerald-500 bg-emerald-500/5 text-[var(--color-text-primary)]"
                    : "border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-emerald-500/50"
                }`}
              >
                <MpesaLogo size="sm" />
                M-PESA
              </button>
            </div>

            <Button
              size="lg"
              className="w-full"
              disabled={isProcessing}
              onClick={() => void handleCheckout()}
            >
              {isProcessing ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  {pendingMethod === "mpesa"
                    ? "Approve the M-PESA prompt on your phone…"
                    : "Waiting for payment..."}
                </>
              ) : (
                <>
                  <Lock className="mr-2 h-4 w-4" />
                  Pay {PLAN_OPTIONS.find((o) => o.id === selectedPlan)?.price}{" "}
                  {selectedMethod === "mpesa" ? "via M-PESA" : "with card"}
                </>
              )}
            </Button>

            {!isProcessing && (
              <p className="text-center text-xs" style={{ color: "var(--color-text-secondary)" }}>
                {selectedMethod === "mpesa"
                  ? "You'll enter your Safaricom number and approve the prompt on your phone."
                  : "Secure checkout via Paystack. Card subscriptions renew automatically."}
              </p>
            )}

            {!isProcessing && (
              <div className="flex items-center justify-center gap-3 text-sm" style={{ color: "var(--color-text-secondary)" }}>
                <Lock className="h-3.5 w-3.5" />
                <span>Secure checkout via Paystack</span>
              </div>
            )}

            {error && (
              <div className="rounded-lg border border-red-500/20 bg-red-500/5 p-3 text-center">
                <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPayDialog(false)} disabled={isProcessing}>
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel Subscription Dialog */}
      <AlertDialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel subscription?</AlertDialogTitle>
            <AlertDialogDescription>
              Your access will end at your current billing date. To stop automatic card renewals
              first, you can also disable the subscription from the Paystack email you received.
              Your data will be preserved in read-only mode.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep subscription</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleCancelSubscription}
              disabled={isCanceling}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isCanceling ? (
                <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Cancelling...</>
              ) : (
                "Cancel subscription"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <PaymentMethodsSection />
    </SettingsSectionLayout>
  );
};
