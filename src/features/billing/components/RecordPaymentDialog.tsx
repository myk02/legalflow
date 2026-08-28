import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Doc, Id } from "@convex/_generated/dataModel";

interface RecordPaymentDialogProps {
  isOpen: boolean;
  onClose: () => void;
  clients: Doc<"clients">[];
  invoices: Doc<"invoices">[];
  getClientName: (clientId: string) => string;
  onSubmit: (data: {
    clientId: Id<"clients">;
    amount: number;
    method: string;
    reference?: string;
    invoiceId?: Id<"invoices">;
  }) => Promise<void | Id<"payments">>;
}

export const RecordPaymentDialog = ({
  isOpen,
  onClose,
  clients,
  invoices,
  getClientName,
  onSubmit,
}: RecordPaymentDialogProps) => {
  void getClientName;
  const [clientId, setClientId] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("mpesa");
  const [reference, setReference] = useState("");
  const [invoiceId, setInvoiceId] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const unpaidInvoices = invoices.filter(
    (inv) =>
      (inv.status === "sent" || inv.status === "overdue" || inv.status === "partially_paid") &&
      (!clientId || inv.clientId === clientId)
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientId || !amount) return;

    setIsSubmitting(true);
    try {
      await onSubmit({
        clientId: clientId as Id<"clients">,
        amount: parseFloat(amount),
        method,
        reference: reference || undefined,
        invoiceId: invoiceId ? (invoiceId as Id<"invoices">) : undefined,
      });
      
      // Reset form
      setClientId("");
      setAmount("");
      setMethod("mpesa");
      setReference("");
      setInvoiceId("");
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-[95vw] sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Record Payment</DialogTitle>
          <DialogDescription>
            Record a payment received from a client
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-2">
          {/* Client */}
          <div className="space-y-2">
            <Label htmlFor="client">Client *</Label>
            <Select value={clientId} onValueChange={setClientId}>
              <SelectTrigger className="min-h-[44px]">
                <SelectValue placeholder="Select client" />
              </SelectTrigger>
              <SelectContent>
                {clients.map((client) => (
                  <SelectItem key={client._id} value={client._id}>
                    {client.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Invoice (Optional) */}
          {unpaidInvoices.length > 0 && (
            <div className="space-y-2">
              <Label htmlFor="invoice">Link to Invoice (Optional)</Label>
              <Select value={invoiceId || "none"} onValueChange={(v) => setInvoiceId(v === "none" ? "" : v)}>
                <SelectTrigger className="min-h-[44px]">
                  <SelectValue placeholder="Select invoice" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {unpaidInvoices.map((invoice) => (
                    <SelectItem key={invoice._id} value={invoice._id}>
                      {invoice.invoiceNumber} - KES {invoice.total.toLocaleString()}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Amount */}
          <div className="space-y-2">
            <Label htmlFor="amount">Amount *</Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="min-h-[44px]"
              required
            />
          </div>

          {/* Payment Method */}
          <div className="space-y-2">
            <Label htmlFor="method">Payment Method *</Label>
            <Select value={method} onValueChange={setMethod}>
              <SelectTrigger className="min-h-[44px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="mpesa">M-Pesa</SelectItem>
                <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                <SelectItem value="cash">Cash</SelectItem>
                <SelectItem value="cheque">Cheque</SelectItem>
                <SelectItem value="card">Card</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Reference */}
          <div className="space-y-2">
            <Label htmlFor="reference">Reference Number (Optional)</Label>
            <Input
              id="reference"
              placeholder="e.g., Transaction ID, Cheque Number"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              className="min-h-[44px]"
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} className="min-h-[44px]">
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting || !clientId || !amount} className="min-h-[44px]">
              {isSubmitting ? "Recording..." : "Record Payment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
