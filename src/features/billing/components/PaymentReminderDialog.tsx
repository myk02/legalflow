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
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Bell, Info, Mail, CreditCard, Building2, Phone } from "lucide-react";
import { Id } from "@convex/_generated/dataModel";

interface PaymentReminderDialogProps {
  isOpen: boolean;
  onClose: () => void;
  invoiceNumber: string;
  clientName: string;
  amount: number;
  dueDate: number;
  onSend: (invoiceId: Id<"invoices">, customMessage?: string) => Promise<void>;
  invoiceId: Id<"invoices">;
}

export const PaymentReminderDialog = ({
  isOpen,
  onClose,
  invoiceNumber,
  clientName,
  amount,
  dueDate,
  onSend,
  invoiceId,
}: PaymentReminderDialogProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const daysOverdue = Math.floor((Date.now() - dueDate) / (1000 * 60 * 60 * 24));
  const isOverdue = daysOverdue > 0;
  const daysUntilDue = Math.ceil((dueDate - Date.now()) / (1000 * 60 * 60 * 24));

  const handleSend = async () => {
    setIsSubmitting(true);
    try {
      await onSend(invoiceId);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-[95vw] sm:max-w-[650px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" style={{ color: "var(--color-accent)" }} />
            Send Payment Reminder
          </DialogTitle>
          <DialogDescription>
            {isOverdue
              ? `This invoice is ${daysOverdue} day${daysOverdue !== 1 ? 's' : ''} overdue`
              : `This invoice is due in ${daysUntilDue} day${daysUntilDue !== 1 ? 's' : ''}`}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          {/* Status Alert */}
          {isOverdue ? (
            <Alert variant="destructive">
              <Info className="h-4 w-4" />
              <AlertDescription>
                This invoice is overdue. A professional payment reminder will be sent immediately.
              </AlertDescription>
            </Alert>
          ) : (
            <Alert style={{ backgroundColor: "rgba(26, 39, 68, 0.06)", borderColor: "var(--color-border)" }}>
              <Info className="h-4 w-4" style={{ color: "var(--color-primary)" }} />
              <AlertDescription style={{ color: "var(--color-text-primary)" }}>
                A professional payment reminder will be sent to the client via email.
              </AlertDescription>
            </Alert>
          )}

          {/* Invoice Details */}
          <div className="p-2 rounded-lg" style={{ backgroundColor: "var(--color-bg)" }}>
            <h3 className="font-semibold text-sm" style={{ color: "var(--color-text-primary)" }}>Invoice Details</h3>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <span style={{ color: "var(--color-text-secondary)" }}>Invoice Number:</span>
                <p className="font-semibold" style={{ color: "var(--color-text-primary)" }}>{invoiceNumber}</p>
              </div>
              <div>
                <span style={{ color: "var(--color-text-secondary)" }}>Client:</span>
                <p className="font-semibold" style={{ color: "var(--color-text-primary)" }}>{clientName}</p>
              </div>
              <div>
                <span style={{ color: "var(--color-text-secondary)" }}>Amount Due:</span>
                <p className="font-semibold text-lg" style={{ color: "var(--color-text-primary)" }}>KES {amount.toLocaleString()}</p>
              </div>
              <div>
                <span style={{ color: "var(--color-text-secondary)" }}>Due Date:</span>
                <p className={`font-semibold ${isOverdue ? '' : ''}`} style={{ color: isOverdue ? "var(--color-danger)" : "var(--color-text-primary)" }}>
                  {new Date(dueDate).toLocaleDateString()}
                </p>
              </div>
            </div>
          </div>

          {/* Email Content Preview */}
          <div className="space-y-2">
            <h3 className="font-semibold text-sm" style={{ color: "var(--color-text-primary)" }}>Email Will Include:</h3>
            <div className="space-y-2 text-sm">
              <div className="flex items-start gap-2">
                <Mail className="h-4 w-4 mt-0.5" style={{ color: "var(--color-text-secondary)" }} />
                <div>
                  <p className="font-medium" style={{ color: "var(--color-text-primary)" }}>Personalized greeting with client's first name</p>
                  <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>Professional and courteous tone</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Info className="h-4 w-4 mt-0.5" style={{ color: "var(--color-text-secondary)" }} />
                <div>
                  <p className="font-medium" style={{ color: "var(--color-text-primary)" }}>Complete invoice details and line items</p>
                  <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>Invoice number, dates, services provided, and amounts</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <CreditCard className="h-4 w-4 mt-0.5" style={{ color: "var(--color-text-secondary)" }} />
                <div>
                  <p className="font-medium" style={{ color: "var(--color-text-primary)" }}>Online payment link</p>
                  <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>Secure payment portal with card and M-PESA options</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Building2 className="h-4 w-4 mt-0.5" style={{ color: "var(--color-text-secondary)" }} />
                <div>
                  <p className="font-medium" style={{ color: "var(--color-text-primary)" }}>Bank transfer details</p>
                  <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>Complete banking information from your settings</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Phone className="h-4 w-4 mt-0.5" style={{ color: "var(--color-text-secondary)" }} />
                <div>
                  <p className="font-medium" style={{ color: "var(--color-text-primary)" }}>Contact information</p>
                  <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>Billing department email and phone for questions</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} className="legal-btn-outline min-h-[44px]">
            Cancel
          </Button>
          <Button
            onClick={handleSend}
            disabled={isSubmitting}
            className="min-h-[44px]"
            style={{ backgroundColor: "var(--color-accent)", color: "hsl(var(--accent-foreground))" }}
          >
            {isSubmitting ? "Sending..." : "Send Reminder Email"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
