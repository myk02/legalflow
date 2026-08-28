import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { useNavigate } from "react-router-dom";
import { api } from "@convex/_generated/api";
import { Id } from "@convex/_generated/dataModel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  DollarSign,
  Calendar,
  AlertCircle,
  CheckCircle,
} from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import LoadingSpinner from "@/components/LoadingSpinner";

interface PaymentPortalProps {
  clientId: Id<"clients">;
}

export default function PaymentPortal({ clientId }: PaymentPortalProps) {
  const { toast } = useToast();
  const [payingInvoiceId, setPayingInvoiceId] = useState<string | null>(null);
  const navigate = useNavigate();

  const portalData = useQuery(api.portalEnhanced.getEnhancedPortalData, { clientId });
  const ensureToken = useMutation(api.portalEnhanced.ensureInvoiceTokenForClient);
  const invoices = portalData?.invoices || [];

  const unpaidInvoices = invoices.filter(
    (inv) =>
      inv.status === "sent" ||
      inv.status === "overdue" ||
      inv.status === "partially_paid"
  );
  const paidInvoices = invoices.filter((inv) => inv.status === "paid");

  const totalOutstanding = unpaidInvoices.reduce((sum, inv) => sum + inv.total, 0);
  const totalPaid = paidInvoices.reduce((sum, inv) => sum + inv.total, 0);

  // Route to the shared tokenized pay page (Paystack popup: M-PESA / card).
  const handlePaymentClick = async (invoice: any) => {
    if (payingInvoiceId) return;
    setPayingInvoiceId(invoice._id);
    try {
      const token = await ensureToken({ clientId, invoiceId: invoice._id });
      navigate(`/billing/invoice/${token}/pay`);
    } catch (error) {
      console.error("Failed to open payment page:", error);
      toast({
        title: "Could not open payment",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
      setPayingInvoiceId(null);
    }
  };

  if (!portalData) {
    return <LoadingSpinner />;
  }

  return (
    <div className="legal-page space-y-2">
      <header>
        <h2 className="legal-page-title text-xl">Invoices & payments</h2>
        <p className="legal-page-desc">Manage your billing and payments</p>
      </header>

      <div className="grid gap-2 sm:grid-cols-3">
        {[
          { label: "Outstanding", value: `KES ${totalOutstanding.toLocaleString()}`, icon: AlertCircle },
          { label: "Total paid", value: `KES ${totalPaid.toLocaleString()}`, icon: CheckCircle },
          {
            label: "Total invoiced",
            value: `KES ${(totalOutstanding + totalPaid).toLocaleString()}`,
            icon: DollarSign,
          },
        ].map(({ label, value, icon: Icon }) => (
          <article key={label} className="legal-stat-card">
            <div className="flex items-center gap-2 mb-1">
              <Icon className="h-4 w-4" style={{ color: "var(--color-accent)" }} />
              <p className="legal-stat-label mb-0">{label}</p>
            </div>
            <p className="legal-stat-value text-xl">{value}</p>
          </article>
        ))}
      </div>

      {/* Unpaid Invoices */}
      {unpaidInvoices.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Unpaid Invoices</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {unpaidInvoices.map((invoice) => {
                const isOverdue = invoice.status === "overdue";
                return (
                  <div
                    key={invoice._id}
                    className="flex items-center justify-between p-2 border rounded-lg"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h4 className="font-semibold">{invoice.invoiceNumber}</h4>
                        <Badge variant={isOverdue ? "destructive" : "default"}>
                          {invoice.status}
                        </Badge>
                      </div>
                      <div className="text-sm text-muted-foreground space-y-1">
                        <div className="flex items-center gap-2">
                          <span>Date: {format(invoice.date, "MMM d, yyyy")}</span>
                          <span>Due: {format(invoice.dueDate, "MMM d, yyyy")}</span>
                        </div>
                        <p className="text-lg font-semibold text-foreground">
                          Amount: KES {invoice.total.toLocaleString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button size="sm" onClick={() => handlePaymentClick(invoice)} disabled={payingInvoiceId === invoice._id}>
                        {payingInvoiceId === invoice._id ? "Opening…" : "Pay Now"}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Payment History */}
      <Card>
        <CardHeader>
          <CardTitle>Payment History</CardTitle>
        </CardHeader>
        <CardContent>
          {paidInvoices.length === 0 ? (
            <p className="text-center text-muted-foreground py-4">No payment history</p>
          ) : (
            <div className="space-y-2">
              {paidInvoices.map((invoice) => (
                <div
                  key={invoice._id}
                  className="flex items-center justify-between p-2 border rounded-lg"
                >
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-5 w-5 text-green-600" />
                    <div>
                      <p className="font-medium">{invoice.invoiceNumber}</p>
                      <p className="text-sm text-muted-foreground">
                        Paid on {format(invoice.paidDate || invoice.date, "MMM d, yyyy")}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">KES {invoice.total.toLocaleString()}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

    </div>
  );
}
