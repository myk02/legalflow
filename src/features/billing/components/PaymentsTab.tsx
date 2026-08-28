import { useState, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Plus, Mail, CheckCircle2, Search, Calendar, CreditCard } from "lucide-react";
import { format } from "date-fns";
import { Doc, Id } from "@convex/_generated/dataModel";

interface PaymentsTabProps {
  payments: Doc<"payments">[];
  getClientName: (clientId: string) => string;
  getClientById: (clientId: string) => Doc<"clients"> | undefined;
  onSendReceipt: (paymentId: Id<"payments">) => void;
  onRecordPayment: () => void;
}

export const PaymentsTab = ({
  payments,
  getClientName,
  getClientById,
  onSendReceipt,
  onRecordPayment,
}: PaymentsTabProps) => {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredPayments = useMemo(() => {
    return payments.filter((payment) => {
      const clientName = getClientName(payment.clientId);
      const searchMatch =
        !searchQuery ||
        clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        payment.reference?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        payment.method.toLowerCase().includes(searchQuery.toLowerCase());
      return searchMatch;
    });
  }, [payments, searchQuery, getClientName]);

  const sortedPayments = useMemo(() => {
    return [...filteredPayments].sort((a, b) => b.paymentDate - a.paymentDate);
  }, [filteredPayments]);

  return (
    <div className="space-y-2">
      {/* Header and Actions */}
      <Card className="legal-panel legal-panel--static">
        <CardContent className="p-2">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4" style={{ color: "var(--color-text-secondary)" }} />
              <Input
                placeholder="Search payments..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 min-h-[44px]"
              />
            </div>
            <Button onClick={onRecordPayment} className="legal-btn-primary min-h-[44px]">
              <Plus className="h-4 w-4 mr-2" />
              Record Payment
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Payments List */}
      <div className="space-y-2">
        {sortedPayments.length === 0 ? (
          <Card className="legal-panel legal-panel--static">
            <CardContent className="p-12 text-center">
              <CreditCard className="h-12 w-12 mx-auto mb-3" style={{ color: "var(--color-text-secondary)", opacity: 0.5 }} />
              <p className="font-medium" style={{ color: "var(--color-text-secondary)" }}>No payments recorded</p>
              <p className="text-sm mt-1" style={{ color: "var(--color-text-secondary)" }}>
                {searchQuery 
                  ? "No payments match your search"
                  : "Record payments to track your cash flow"}
              </p>
            </CardContent>
          </Card>
        ) : (
          sortedPayments.map((payment) => {
            const client = getClientById(payment.clientId);
            return (
              <Card
                key={payment._id}
                className="legal-panel legal-panel--static"
                style={{ borderLeft: "4px solid var(--color-success)" }}
              >
                <CardContent className="p-2 sm:p-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex-1 space-y-2">
                      {/* Client and Status */}
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-lg" style={{ color: "var(--color-text-primary)" }}>{getClientName(payment.clientId)}</h3>
                        {payment.receiptSent && (
                          <Badge style={{ backgroundColor: "rgba(46, 125, 50, 0.12)", color: "var(--color-success)" }}>
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                            Receipt Sent
                          </Badge>
                        )}
                      </div>

                      {/* Payment Details */}
                      <div className="flex flex-wrap gap-2 text-sm" style={{ color: "var(--color-text-secondary)" }}>
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4" />
                          <span>{format(new Date(payment.paymentDate), "MMM d, yyyy")}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <CreditCard className="h-4 w-4" />
                          <span className="capitalize">{payment.method}</span>
                        </div>
                        {payment.reference && (
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs px-2 py-1 rounded" style={{ backgroundColor: "var(--color-bg)" }}>
                              {payment.reference}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Email Warning */}
                      {!client?.email && (
                        <div className="flex items-center gap-2 text-sm" style={{ color: "var(--color-accent)" }}>
                          <span>No email address on file</span>
                        </div>
                      )}
                    </div>

                    {/* Amount and Actions */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2">
                      <div className="text-left sm:text-right">
                        <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>Amount</p>
                        <p className="text-2xl font-bold" style={{ color: "var(--color-success)" }}>
                          KES {payment.amount.toLocaleString()}
                        </p>
                      </div>

                      <Button
                        variant="outline"
                        onClick={() => onSendReceipt(payment._id)}
                        disabled={!client?.email}
                        className="legal-btn-outline min-h-[44px]"
                      >
                        <Mail className="h-4 w-4 mr-2" />
                        {payment.receiptSent ? "Resend Receipt" : "Send Receipt"}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
};
