import { useState, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { FileText, Send, CheckCircle, Search, Calendar, DollarSign, Download, Bell, CreditCard, Building2, Smartphone, AlertCircle, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { Doc, Id } from "@convex/_generated/dataModel";
import { downloadInvoicePDF, InvoiceData } from "../utils/pdfGenerator";

interface PaymentMethodDetail {
  label: string;
  value: string;
}

interface PaymentMethod {
  _id: Id<"paymentMethods">;
  type?: string;
  displayName?: string;
  details: PaymentMethodDetail[];
  isDefault: boolean;
}

interface InvoicesTabProps {
  invoices: Doc<"invoices">[];
  paymentMethods: PaymentMethod[];
  getClientName: (clientId: string) => string;
  getClientById: (clientId: string) => Doc<"clients"> | undefined;
  onSendInvoice: (id: Id<"invoices">, paymentMethodIds: Id<"paymentMethods">[]) => void;
  onUpdatePaymentMethods: (id: Id<"invoices">, paymentMethodIds: Id<"paymentMethods">[]) => void;
  onMarkPaid: (id: Id<"invoices">) => void;
  onSendReminder: (invoice: Doc<"invoices">) => void;
  bucketFilter?: "current" | "31-60" | "61-90" | "90+" | null;
  onClearBucketFilter?: () => void;
}

const statusColors: Record<string, { bg: string; text: string; border: string }> = {
  draft: { bg: "rgba(107, 114, 128, 0.12)", text: "var(--color-text-secondary)", border: "var(--color-border)" },
  sent: { bg: "rgba(26, 39, 68, 0.08)", text: "var(--color-primary)", border: "var(--color-primary)" },
  paid: { bg: "rgba(46, 125, 50, 0.12)", text: "var(--color-success)", border: "var(--color-success)" },
  overdue: { bg: "rgba(192, 57, 43, 0.12)", text: "var(--color-danger)", border: "var(--color-danger)" },
  partially_paid: { bg: "rgba(255, 193, 7, 0.15)", text: "#b8860b", border: "#b8860b" },
};

const statusBorderColors: Record<string, string> = {
  draft: "var(--color-text-secondary)",
  sent: "var(--color-primary)",
  paid: "var(--color-success)",
  overdue: "var(--color-danger)",
  partially_paid: "#b8860b",
};

export const InvoicesTab = ({ 
  invoices, 
  paymentMethods,
  getClientName, 
  getClientById,
  onSendInvoice,
  onUpdatePaymentMethods,
  onMarkPaid,
  onSendReminder,
  bucketFilter,
  onClearBucketFilter,
}: InvoicesTabProps) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sendDialogOpen, setSendDialogOpen] = useState(false);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<Id<"invoices"> | null>(null);
  const [selectedPaymentMethodIds, setSelectedPaymentMethodIds] = useState<Id<"paymentMethods">[]>([]);
  const [isSending, setIsSending] = useState(false);

  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      const statusMatch = statusFilter === "all" || inv.status === statusFilter;
      const searchMatch =
        !searchQuery ||
        inv.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        getClientName(inv.clientId).toLowerCase().includes(searchQuery.toLowerCase());
      let bucketMatch = true;
      if (bucketFilter) {
        const daysOverdue = Math.floor((Date.now() - inv.dueDate) / 86_400_000);
        const isUnpaid = ["sent", "overdue", "partially_paid"].includes(inv.status ?? "");
        if (!isUnpaid) {
          bucketMatch = false;
        } else if (bucketFilter === "current") {
          bucketMatch = daysOverdue <= 30;
        } else if (bucketFilter === "31-60") {
          bucketMatch = daysOverdue > 30 && daysOverdue <= 60;
        } else if (bucketFilter === "61-90") {
          bucketMatch = daysOverdue > 60 && daysOverdue <= 90;
        } else {
          bucketMatch = daysOverdue > 90;
        }
      }
      return statusMatch && searchMatch && bucketMatch;
    });
  }, [invoices, statusFilter, searchQuery, getClientName, bucketFilter]);

  const sortedInvoices = useMemo(() => {
    return [...filteredInvoices].sort((a, b) => b.issueDate - a.issueDate);
  }, [filteredInvoices]);

  const handleOpenSendDialog = (invoiceId: Id<"invoices">) => {
    setSelectedInvoiceId(invoiceId);
    const invoice = invoices.find((inv) => inv._id === invoiceId);
    if (invoice?.paymentMethodIds) {
      setSelectedPaymentMethodIds(invoice.paymentMethodIds as Id<"paymentMethods">[]);
    } else {
      const defaults = paymentMethods.filter((pm) => pm.isDefault).map((pm) => pm._id);
      setSelectedPaymentMethodIds(defaults.length > 0 ? defaults : paymentMethods.map((pm) => pm._id));
    }
    setSendDialogOpen(true);
  };

  const handleSendInvoice = async () => {
    if (!selectedInvoiceId) return;
    setIsSending(true);
    try {
      await onUpdatePaymentMethods(selectedInvoiceId, selectedPaymentMethodIds);
      await onSendInvoice(selectedInvoiceId, selectedPaymentMethodIds);
      setSendDialogOpen(false);
    } finally {
      setIsSending(false);
    }
  };

  const togglePaymentMethod = (methodId: Id<"paymentMethods">) => {
    setSelectedPaymentMethodIds((prev) =>
      prev.includes(methodId)
        ? prev.filter((id) => id !== methodId)
        : [...prev, methodId]
    );
  };

  const getMethodIcon = (type: string) => {
    switch (type) {
      case "bank_transfer":
      case "rtgs":
      case "standing_order": return <Building2 className="h-4 w-4" />;
      case "mobile_money": return <Smartphone className="h-4 w-4" />;
      case "credit_card": return <CreditCard className="h-4 w-4" />;
      default: return <CreditCard className="h-4 w-4" />;
    }
  };

  const hasNoPaymentMethods = paymentMethods.length === 0;

  return (
    <div className="space-y-2">
      {hasNoPaymentMethods && (
        <Card className="legal-panel legal-panel--static border-amber-500/20">
          <CardContent className="p-2">
            <div className="flex items-start gap-2">
              <AlertCircle className="h-5 w-5 mt-0.5 text-amber-500 shrink-0" />
              <div className="flex-1">
                <p className="font-medium" style={{ color: "var(--color-text-primary)" }}>No payment methods configured</p>
                <p className="text-sm mt-1" style={{ color: "var(--color-text-secondary)" }}>
                  Set up payment methods in <a href="/settings/subscription" className="underline" style={{ color: "var(--color-accent)" }}>Settings ? Subscription & billing</a> so clients can see payment instructions on invoices.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filters */}
      <Card className="legal-panel legal-panel--static">
        <CardContent className="p-2">
          {bucketFilter && (
            <div className="mb-3 flex items-center gap-2">
              <Badge variant="outline" className="gap-1 border-accent/50 text-accent">
                Aging: {bucketFilter === "current" ? "0–30 days" : bucketFilter}
              </Badge>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs"
                onClick={() => onClearBucketFilter?.()}
              >
                Clear
              </Button>
            </div>
          )}
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4" style={{ color: "var(--color-text-secondary)" }} />
              <Input
                placeholder="Search invoices..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 min-h-[44px]"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[200px] min-h-[44px]">
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="sent">Sent</SelectItem>
                <SelectItem value="paid">Paid</SelectItem>
                <SelectItem value="overdue">Overdue</SelectItem>
                <SelectItem value="partially_paid">Partially Paid</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Invoices List */}
      <div className="space-y-2">
        {sortedInvoices.length === 0 ? (
          <Card className="legal-panel legal-panel--static">
            <CardContent className="p-12 text-center">
              <FileText className="h-12 w-12 mx-auto mb-3" style={{ color: "var(--color-text-secondary)", opacity: 0.5 }} />
              <p className="font-medium" style={{ color: "var(--color-text-secondary)" }}>No invoices found</p>
              <p className="text-sm mt-1" style={{ color: "var(--color-text-secondary)" }}>
                {searchQuery || statusFilter !== "all" 
                  ? "Try adjusting your filters"
                  : "Create your first invoice from unbilled time"}
              </p>
            </CardContent>
          </Card>
        ) : (
          sortedInvoices.map((invoice) => {
            const colors = statusColors[invoice.status as keyof typeof statusColors] || statusColors.draft;
            const borderColor = statusBorderColors[invoice.status as keyof typeof statusBorderColors] || statusBorderColors.draft;
            const client = getClientById(invoice.clientId);
            
            const handleDownloadPDF = () => {
              const pmDetails = (invoice.paymentMethodIds || [])
                .map((pmId) => paymentMethods.find((pm) => pm._id === pmId))
                .filter(Boolean) as PaymentMethod[];

              const invoiceData: InvoiceData = {
                invoice,
                clientName: getClientName(invoice.clientId),
                clientEmail: client?.email,
                clientPhone: client?.phone,
                paymentMethods: pmDetails.map((pm) => ({
                  type: pm.type ?? "",
                  displayName: pm.displayName ?? "",
                  details: pm.details,
                })),
              };
              downloadInvoicePDF(invoiceData);
            };
            
            return (
              <Card
                key={invoice._id}
                className="legal-panel legal-panel--static"
                style={{ borderLeft: `4px solid ${borderColor}` }}
              >
                <CardContent className="p-2 sm:p-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex-1 space-y-2">
                      {/* Invoice Number and Status */}
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-lg" style={{ color: "var(--color-text-primary)" }}>{invoice.invoiceNumber}</h3>
                        <Badge style={{ backgroundColor: colors.bg, color: colors.text, fontWeight: 600 }}>
                          {invoice.status.toUpperCase()}
                        </Badge>
                      </div>

                      {/* Client and Date Info */}
                      <div className="flex flex-wrap gap-2 text-sm" style={{ color: "var(--color-text-secondary)" }}>
                        <div className="flex items-center gap-2">
                          <DollarSign className="h-4 w-4" />
                          <span className="font-medium" style={{ color: "var(--color-text-primary)" }}>
                            {getClientName(invoice.clientId)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4" />
                          <span>Issued: {format(new Date(invoice.issueDate), "MMM d, yyyy")}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4" />
                          <span>Due: {format(new Date(invoice.dueDate), "MMM d, yyyy")}</span>
                        </div>
                      </div>
                    </div>

                    {/* Amount and Actions */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2">
                      <div className="text-left sm:text-right">
                        <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>Amount</p>
                        <p className="text-2xl font-bold" style={{ color: "var(--color-text-primary)" }}>
                          KES {invoice.total.toLocaleString()}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <Button
                          variant="outline"
                          onClick={handleDownloadPDF}
                          className="legal-btn-outline min-h-[44px]"
                          title="Download PDF"
                        >
                          <Download className="h-4 w-4 sm:mr-2" />
                          <span className="hidden sm:inline">PDF</span>
                        </Button>
                        
                        {(invoice.status === "sent" || invoice.status === "overdue" || invoice.status === "partially_paid") && (
                          <Button
                            variant="outline"
                            onClick={() => onSendReminder(invoice)}
                            className="legal-btn-outline min-h-[44px]"
                            title="Send Payment Reminder"
                          >
                            <Bell className="h-4 w-4 sm:mr-2" />
                            <span className="hidden sm:inline">Remind</span>
                          </Button>
                        )}
                        
                        {invoice.status === "draft" && (
                          <Button
                            onClick={() => handleOpenSendDialog(invoice._id)}
                            className="legal-btn-primary min-h-[44px]"
                          >
                            <Send className="h-4 w-4 mr-2" />
                            Send
                          </Button>
                        )}
                        
                        {(invoice.status === "sent" || invoice.status === "overdue" || invoice.status === "partially_paid") && (
                          <Button
                            onClick={() => onMarkPaid(invoice._id)}
                            className="min-h-[44px]"
                            style={{ backgroundColor: "var(--color-success)", color: "hsl(var(--success-foreground))" }}
                          >
                            <CheckCircle className="h-4 w-4 mr-2" />
                            Mark Paid
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Send Invoice Dialog with Payment Methods */}
      <Dialog open={sendDialogOpen} onOpenChange={setSendDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Send Invoice</DialogTitle>
            <DialogDescription>
              Select payment methods to include on this invoice. Clients will see these instructions.
            </DialogDescription>
          </DialogHeader>

          {hasNoPaymentMethods ? (
            <div className="py-4 text-center">
              <CreditCard className="h-10 w-10 mx-auto mb-3" style={{ color: "var(--color-text-secondary)", opacity: 0.5 }} />
              <p className="font-medium" style={{ color: "var(--color-text-primary)" }}>No payment methods set up</p>
              <p className="text-sm mt-1 mb-4" style={{ color: "var(--color-text-secondary)" }}>
                Configure payment methods in Settings first.
              </p>
              <Button asChild>
                <a href="/settings/subscription">Go to Settings</a>
              </Button>
            </div>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {paymentMethods.map((method) => (
                <div
                  key={method._id}
                  className="flex items-center gap-2 p-2 rounded-lg border border-[var(--color-border)] cursor-pointer hover:bg-[var(--color-bg)] transition-colors"
                  onClick={() => togglePaymentMethod(method._id)}
                >
                  <Checkbox
                    checked={selectedPaymentMethodIds.includes(method._id)}
                    onCheckedChange={() => togglePaymentMethod(method._id)}
                  />
                  <div className="h-9 w-9 rounded-lg bg-[var(--color-bg)] flex items-center justify-center shrink-0" style={{ color: "var(--color-text-secondary)" }}>
                    {getMethodIcon(method.type ?? "")}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-sm" style={{ color: "var(--color-text-primary)" }}>{method.displayName ?? ""}</p>
                      {method.isDefault && <Badge variant="secondary" className="text-xs">Default</Badge>}
                    </div>
                    <p className="text-xs mt-0.5" style={{ color: "var(--color-text-secondary)" }}>
                      {method.details && method.details.length > 0 && method.details[0].value}
                      {method.details && method.details.length > 1 && ` · ${method.details.length - 1} more`}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setSendDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSendInvoice}
              disabled={isSending || selectedPaymentMethodIds.length === 0}
            >
              {isSending ? (
                <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Sending...</>
              ) : (
                <><Send className="h-4 w-4 mr-2" />Send Invoice</>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
