import { useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { useQuery, useAction } from "convex/react";
import { api } from "@convex/_generated/api";
import { format } from "date-fns";
import {
  CheckCircle2,
  Landmark,
  Mail,
  Phone,
  AlertCircle,
  Smartphone,
  CreditCard,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { loadPaystack, preloadPaystack } from "@/lib/paystackClient";
import { cn } from "@/lib/utils";

type PayMethod = "mpesa" | "card";

export default function InvoicePayPage() {
  const { token } = useParams<{ token: string }>();
  const [searchParams] = useSearchParams();

  const info = useQuery(
    api.invoices.getPublicPaymentInfoByToken,
    token ? { token } : "skip"
  );
  const payContext = useQuery(
    api.invoicePayments.getInvoicePaymentContext,
    token ? { token } : "skip"
  );
  const payConfig = useQuery(api.invoicePayments.getPublicPayConfig);

  const initializePayment = useAction(api.invoicePayments.initializeInvoicePayment);
  const confirmPayment = useAction(api.invoicePayments.confirmInvoicePayment);

  const [method, setMethod] = useState<PayMethod>("mpesa");
  const [payerEmail, setPayerEmail] = useState("");
  const [starting, setStarting] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handledRedirectRef = useRef(false);

  // Warm up the Paystack SDK.
  useEffect(() => {
    preloadPaystack();
  }, []);

  // Prefill payer email from the invoice's client once loaded.
  useEffect(() => {
    if (!payerEmail && payContext?.payerEmail) {
      setPayerEmail(payContext.payerEmail);
    }
  }, [payContext?.payerEmail, payerEmail]);

  const confirmAndRefresh = async (reference: string) => {
    await confirmPayment({ token: token ?? "", reference });
  };

  // Return from hosted-checkout redirect: ?reference=…&trxref=…
  useEffect(() => {
    if (handledRedirectRef.current || !token) return;
    const reference =
      searchParams.get("reference") || searchParams.get("trxref");
    if (!reference) return;

    handledRedirectRef.current = true;
    window.history.replaceState({}, "", window.location.pathname);
    setConfirming(true);
    void confirmAndRefresh(reference)
      .then(() => {
        setConfirming(false);
      })
      .catch((err) => {
        console.error("Failed to confirm invoice payment:", err);
        setConfirming(false);
        setError(
          err instanceof Error
            ? `${err.message} (Ref: ${reference})`
            : `Payment received but could not be confirmed. Please contact support with reference ${reference}.`
        );
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, token]);

  if (info === undefined || payConfig === undefined) {
    return (
      <Shell>
        <p className="text-muted-foreground animate-pulse text-center py-16">
          Loading invoice…
        </p>
      </Shell>
    );
  }

  if (info === null) {
    return (
      <Shell>
        <Centered>
          <AlertCircle className="h-10 w-10 text-destructive mb-3" />
          <h1 className="text-lg font-semibold">Invoice not found</h1>
          <p className="text-sm text-muted-foreground mt-1">
            This link may be incorrect or the invoice no longer exists.
          </p>
        </Centered>
      </Shell>
    );
  }

  const isPaid = info.status === "paid" || Boolean(info.paidDate);
  const paymentsReady = Boolean(payConfig?.publicKey);
  const balanceDue = payContext?.balanceDue ?? 0;

  const startCheckout = async () => {
    if (!token || starting || confirming) return;
    if (!paymentsReady) {
      setError("Online payments are being set up. Please pay by bank transfer for now.");
      return;
    }
    if (balanceDue <= 0) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payerEmail.trim())) {
      setError("Enter a valid email address to receive your receipt.");
      return;
    }

    setError(null);
    setStarting(true);
    try {
      const init = await initializePayment({
        token,
        method,
        payerEmail: payerEmail.trim(),
        callbackOrigin: window.location.origin,
      });

      let PaystackPop: Awaited<ReturnType<typeof loadPaystack>>;
      try {
        PaystackPop = await loadPaystack();
      } catch (loadError) {
        console.warn("Paystack popup unavailable, falling back to hosted checkout:", loadError);
        window.location.href = init.authorizationUrl;
        return;
      }

      const popup = new PaystackPop();
      popup.resumeTransaction(init.accessCode, {
        onSuccess: async (transaction) => {
          try {
            await confirmAndRefresh(transaction.reference);
          } catch (confirmError) {
            console.error("Failed to confirm invoice payment:", confirmError);
            setError(
              confirmError instanceof Error
                ? `${confirmError.message} (Ref: ${transaction.reference})`
                : `Payment received but confirmation failed. Reference: ${transaction.reference}`
            );
          } finally {
            setStarting(false);
          }
        },
        onCancel: () => {
          setStarting(false);
        },
        onError: (err) => {
          setStarting(false);
          setError(err.message || "Payment failed. Please try again.");
        },
      });
    } catch (initError) {
      console.error("Failed to start payment:", initError);
      setStarting(false);
      setError(initError instanceof Error ? initError.message : "Could not start payment.");
    }
  };

  return (
    <Shell>
      <div className="w-full max-w-lg mx-auto">
        <div className="legal-panel legal-panel--static p-2 sm:p-8">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            {info.firmName || "Your law firm"}
          </p>
          <h1 className="text-xl font-semibold mt-1">
            Invoice {info.invoiceNumber || ""}
          </h1>

          {isPaid ? (
            <div className="mt-8 text-center py-4">
              <CheckCircle2 className="h-12 w-12 mx-auto text-green-600 dark:text-green-400 mb-3" />
              <p className="font-medium">This invoice has been paid</p>
              {info.paidDate && (
                <p className="text-sm text-muted-foreground mt-1">
                  Paid on {format(new Date(info.paidDate), "MMMM d, yyyy")}. Thank you.
                </p>
              )}
            </div>
          ) : (
            <>
              <div className="mt-6 flex items-end justify-between gap-2 flex-wrap">
                <div>
                  <p className="text-sm text-muted-foreground">Amount due</p>
                  <p className="text-3xl font-semibold tabular-nums">
                    {info.currency} {Number(balanceDue || info.amount || 0).toLocaleString()}
                  </p>
                </div>
                {info.dueDate && (
                  <Badgeish>
                    Due {format(new Date(info.dueDate), "MMM d, yyyy")}
                  </Badgeish>
                )}
              </div>

              {/* Online payment */}
              <div className="mt-6 rounded-md border p-3 space-y-3">
                <h2 className="flex items-center gap-2 text-sm font-semibold">
                  <ShieldCheck className="h-4 w-4" />
                  Pay online — M-PESA or card
                </h2>

                {!paymentsReady ? (
                  <p className="text-sm text-muted-foreground">
                    Online payments are being set up. Please use the bank transfer
                    details below for now.
                  </p>
                ) : confirming ? (
                  <p className="text-sm text-muted-foreground flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" /> Confirming your payment…
                  </p>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setMethod("mpesa")}
                        aria-pressed={method === "mpesa"}
                        className={cn(
                          "flex items-center gap-2 rounded-lg border p-2.5 text-left transition-all",
                          method === "mpesa"
                            ? "border-[var(--color-accent)] ring-1 ring-[var(--color-accent)]"
                            : "opacity-75 hover:opacity-100"
                        )}
                      >
                        <Smartphone className="h-4 w-4 shrink-0" />
                        <span>
                          <span className="block text-sm font-medium">M-PESA</span>
                          <span className="block text-[11px] text-muted-foreground">
                            STK push to your phone
                          </span>
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setMethod("card")}
                        aria-pressed={method === "card"}
                        className={cn(
                          "flex items-center gap-2 rounded-lg border p-2.5 text-left transition-all",
                          method === "card"
                            ? "border-[var(--color-accent)] ring-1 ring-[var(--color-accent)]"
                            : "opacity-75 hover:opacity-100"
                        )}
                      >
                        <CreditCard className="h-4 w-4 shrink-0" />
                        <span>
                          <span className="block text-sm font-medium">Card</span>
                          <span className="block text-[11px] text-muted-foreground">
                            Visa / Mastercard
                          </span>
                        </span>
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="payer-email" className="text-xs font-medium text-muted-foreground">
                        Email for your receipt
                      </label>
                      <Input
                        id="payer-email"
                        type="email"
                        value={payerEmail}
                        onChange={(e) => setPayerEmail(e.target.value)}
                        placeholder="you@example.com"
                      />
                    </div>

                    {error && (
                      <p className="text-xs text-destructive">{error}</p>
                    )}

                    <Button
                      className="w-full h-11 legal-btn-primary border-0"
                      onClick={startCheckout}
                      disabled={starting}
                    >
                      {starting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      {method === "mpesa"
                        ? `Pay KES ${balanceDue.toLocaleString()} via M-PESA`
                        : `Pay KES ${balanceDue.toLocaleString()} with card`}
                    </Button>
                    <p className="text-[11px] text-muted-foreground text-center">
                      Secured by Paystack
                    </p>
                  </>
                )}
              </div>

              {/* Bank transfer fallback */}
              {(info.bankName || info.bankAccountNumber) && (
                <details className="mt-3 rounded-md border p-3">
                  <summary className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                    <Landmark className="h-4 w-4" />
                    Or pay by bank transfer
                  </summary>
                  <dl className="space-y-2 text-sm mt-3">
                    {info.bankName && <Row label="Bank" value={info.bankName} />}
                    {info.bankAccountName && (
                      <Row label="Account name" value={info.bankAccountName} />
                    )}
                    {info.bankAccountNumber && (
                      <Row label="Account number" value={info.bankAccountNumber} copyable />
                    )}
                    {info.bankRoutingNumber && (
                      <Row label="Routing / branch code" value={info.bankRoutingNumber} copyable />
                    )}
                  </dl>
                </details>
              )}

              {(info.firmEmail || info.firmPhone) && (
                <div className="mt-5 text-sm space-y-2">
                  <p className="text-muted-foreground">Questions about this invoice?</p>
                  {info.firmEmail && (
                    <a
                      href={`mailto:${info.firmEmail}?subject=${encodeURIComponent(
                        `Invoice ${info.invoiceNumber ?? ""}`
                      )}`}
                      className="flex items-center gap-2 hover:underline"
                    >
                      <Mail className="h-4 w-4" />
                      {info.firmEmail}
                    </a>
                  )}
                  {info.firmPhone && (
                    <a href={`tel:${info.firmPhone}`} className="flex items-center gap-2 hover:underline">
                      <Phone className="h-4 w-4" />
                      {info.firmPhone}
                    </a>
                  )}
                </div>
              )}
            </>
          )}

          {info.clientName && !isPaid && (
            <p className="text-xs text-muted-foreground mt-8 text-center">
              Prepared for {info.clientName}
            </p>
          )}
        </div>
      </div>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-background p-2 py-10">{children}</div>;
}

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="max-w-md mx-auto text-center pt-16">{children}</div>;
}

function Badgeish({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium text-muted-foreground">
      {children}
    </span>
  );
}

function Row({
  label,
  value,
  copyable,
}: {
  label: string;
  value: string;
  copyable?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="flex items-center gap-2 font-medium tabular-nums text-right">
        {value}
        {copyable && (
          <button
            type="button"
            aria-label={`Copy ${label}`}
            className="text-xs underline text-muted-foreground hover:text-foreground"
            onClick={() => navigator.clipboard?.writeText(value)}
          >
            Copy
          </button>
        )}
      </dd>
    </div>
  );
}
