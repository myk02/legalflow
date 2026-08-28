import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth, useUser } from "@clerk/clerk-react";
import { useAction, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { loadPaystack, preloadPaystack } from "@/lib/paystackClient";
import { toast } from "@/components/ui/sonner";

export type SubscriptionPlan = "monthly" | "yearly";
export type PaymentMethod = "card" | "mpesa";

/**
 * Shared Paystack checkout flow:
 *   1. Backend initializes the transaction (secret key stays server-side).
 *   2a. Preferred: popup resumes it with the returned access code.
 *   2b. Fallback: if the popup SDK can't load (blocked/offline), the user is
 *       redirected to Paystack's hosted checkout page and returns to this
 *       page with ?reference=… which is then confirmed automatically.
 *   3. On success the backend re-verifies against the Paystack API before
 *      activating the subscription.
 *
 * Payment methods:
 *   - card : Paystack plan attached → cards auto-renew each cycle.
 *   - mpesa: one-time STK push charge (mobile money cannot auto-renew);
 *            renewals arrive via the charge.success webhook when the user
 *            pays again.
 */
export function usePaystackCheckout() {
  const { userId } = useAuth();
  const { user } = useUser();

  const config = useQuery(api.paystack.publicConfig);
  const initializeTransaction = useAction(api.paystack.initializeSubscriptionTransaction);
  const confirmSubscription = useAction(api.paystack.confirmSubscription);

  const [pendingPlan, setPendingPlan] = useState<SubscriptionPlan | null>(null);
  const [pendingMethod, setPendingMethod] = useState<PaymentMethod | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handledRedirectRef = useRef(false);

  const email = user?.primaryEmailAddress?.emailAddress ?? "";

  // Warm up the Paystack SDK so checkout opens instantly. If it is blocked,
  // checkout falls back to the hosted redirect page.
  useEffect(() => {
    preloadPaystack();
  }, []);

  const confirmAndFinish = useCallback(
    async (reference: string) => {
      await confirmSubscription({ reference });
      toast.success("Subscription activated! Welcome to LegalFlow Pro.");
      window.location.href = "/";
    },
    [confirmSubscription]
  );

  // Handle return from the hosted-checkout redirect:
  // /subscribe?reference=…&trxref=…
  useEffect(() => {
    if (handledRedirectRef.current) return;
    const params = new URLSearchParams(window.location.search);
    const reference = params.get("reference") || params.get("trxref");
    if (!reference) return;

    handledRedirectRef.current = true;
    // Clean the URL so refreshes don't re-trigger verification.
    window.history.replaceState({}, "", window.location.pathname);

    setIsConfirming(true);
    void confirmAndFinish(reference).catch((confirmError) => {
      console.error("Failed to confirm subscription:", confirmError);
      setIsConfirming(false);
      setError(
        confirmError instanceof Error
          ? `${confirmError.message} (Ref: ${reference})`
          : `Payment received but activation failed. Please contact support with reference ${reference}.`
      );
    });
  }, [confirmAndFinish]);

  const start = useCallback(
    async (plan: SubscriptionPlan, method: PaymentMethod = "card") => {
      if (!userId || !email) {
        setError("You must be signed in with an email address to subscribe.");
        return;
      }
      if (!config?.publicKey) {
        setError("Payments are not configured yet. Please contact support.");
        return;
      }

      setError(null);
      setPendingPlan(plan);
      setPendingMethod(method);

      try {
        const init = await initializeTransaction({
          plan,
          callbackOrigin: window.location.origin,
          method,
        });

        let PaystackPop: Awaited<ReturnType<typeof loadPaystack>>;
        try {
          PaystackPop = await loadPaystack();
        } catch (loadError) {
          console.warn("Paystack popup unavailable, falling back to hosted checkout:", loadError);
          toast.info(
            method === "mpesa"
              ? "Opening Paystack — enter your Safaricom number and approve the M-PESA prompt…"
              : "Opening secure Paystack checkout…"
          );
          window.location.href = init.authorizationUrl;
          return;
        }

        const popup = new PaystackPop();

        popup.resumeTransaction(init.accessCode, {
          onSuccess: async (transaction) => {
            try {
              await confirmSubscription({ reference: transaction.reference });
              toast.success("Subscription activated! Welcome to LegalFlow Pro.", {
                description:
                  method === "mpesa"
                    ? `M-PESA payment received — ${plan === "yearly" ? "KES 12,000" : "KES 1,500"}.`
                    : plan === "yearly"
                      ? "KES 12,000 paid for 12 months of Pro access."
                      : "KES 1,500 paid for 1 month of Pro access.",
              });
              window.location.href = "/";
            } catch (confirmError) {
              console.error("Failed to confirm subscription:", confirmError);
              toast.error("Payment received but activation failed", {
                description:
                  confirmError instanceof Error
                    ? `${confirmError.message} Reference: ${transaction.reference}`
                    : `Please contact support with reference ${transaction.reference}.`,
              });
              setError("Activation failed. Please contact support.");
            } finally {
              setPendingPlan(null);
            }
          },
          onCancel: () => {
            setPendingPlan(null);
            toast.info("Payment cancelled", {
              description: "You can try again whenever you're ready.",
            });
          },
          onError: (err) => {
            setPendingPlan(null);
            setError(err.message || "Payment failed. Please try again or contact support.");
          },
        });
      } catch (initError) {
        console.error("Failed to start Paystack checkout:", initError);
        setPendingPlan(null);
        const message =
          initError instanceof Error ? initError.message : "Could not start checkout.";
        setError(message);
      }
    },
    [userId, email, config?.publicKey, initializeTransaction, confirmSubscription]
  );

  return {
    start,
    pendingPlan,
    pendingMethod,
    isConfirming,
    error,
    setError,
    config,
    isConfiguring: config === undefined,
    plansConfigured: Boolean(config?.monthlyPlanCode && config?.yearlyPlanCode),
  };
}
