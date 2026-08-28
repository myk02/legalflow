/**
 * Payment Methods Configuration Section
 * Flexible system supporting any payment type with custom key-value detail fields
 */

import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import {
  CreditCard,
  Building2,
  Smartphone,
  Plus,
  Trash2,
  CheckCircle,
  Loader2,
  Wallet,
  Banknote,
  QrCode,
  Link,
  Coins,
  Repeat,
  Mail,
  HelpCircle,
  X,
  GripVertical,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Id } from "@convex/_generated/dataModel";

interface DetailField {
  label: string;
  value: string;
}

interface PaymentMethodType {
  id: string;
  label: string;
  icon: React.ReactNode;
  color: string;
  suggestedFields: DetailField[];
}

const PAYMENT_TYPES: PaymentMethodType[] = [
  {
    id: "bank_transfer",
    label: "Bank Transfer",
    icon: <Building2 className="h-4 w-4" />,
    color: "var(--color-primary)",
    suggestedFields: [
      { label: "Bank Name", value: "" },
      { label: "Account Name", value: "" },
      { label: "Account Number", value: "" },
      { label: "Branch Code", value: "" },
      { label: "SWIFT/BIC Code", value: "" },
    ],
  },
  {
    id: "mobile_money",
    label: "Mobile Money",
    icon: <Smartphone className="h-4 w-4" />,
    color: "#10b981",
    suggestedFields: [
      { label: "Provider (e.g., M-Pesa, MTN MoMo)", value: "" },
      { label: "Phone Number", value: "" },
      { label: "Paybill/Till Number", value: "" },
    ],
  },
  {
    id: "credit_card",
    label: "Credit / Debit Card",
    icon: <CreditCard className="h-4 w-4" />,
    color: "#8b5cf6",
    suggestedFields: [
      { label: "Cardholder Name", value: "" },
      { label: "Last 4 Digits", value: "" },
      { label: "Payment Link", value: "" },
    ],
  },
  {
    id: "paypal",
    label: "PayPal",
    icon: <Mail className="h-4 w-4" />,
    color: "#00457C",
    suggestedFields: [
      { label: "PayPal Email", value: "" },
      { label: "PayPal.me Link", value: "" },
    ],
  },
  {
    id: "digital_wallet",
    label: "Digital Wallet",
    icon: <Wallet className="h-4 w-4" />,
    color: "#06b6d4",
    suggestedFields: [
      { label: "Wallet Name (e.g., Apple Pay, Google Pay)", value: "" },
      { label: "Wallet ID / Email", value: "" },
    ],
  },
  {
    id: "cash",
    label: "Cash",
    icon: <Banknote className="h-4 w-4" />,
    color: "#22c55e",
    suggestedFields: [
      { label: "Instructions", value: "Cash payments accepted at our office during business hours." },
      { label: "Office Address", value: "" },
    ],
  },
  {
    id: "check",
    label: "Check / Cheque",
    icon: <Mail className="h-4 w-4" />,
    color: "#f59e0b",
    suggestedFields: [
      { label: "Payable To", value: "" },
      { label: "Mailing Address", value: "" },
    ],
  },
  {
    id: "cryptocurrency",
    label: "Cryptocurrency",
    icon: <Coins className="h-4 w-4" />,
    color: "#f7931a",
    suggestedFields: [
      { label: "Currency (e.g., BTC, ETH, USDT)", value: "" },
      { label: "Wallet Address", value: "" },
      { label: "Network", value: "" },
    ],
  },
  {
    id: "payment_link",
    label: "Payment Link",
    icon: <Link className="h-4 w-4" />,
    color: "#6366f1",
    suggestedFields: [
      { label: "Platform (e.g., Stripe, Flutterwave, Paystack)", value: "" },
      { label: "Payment URL", value: "" },
    ],
  },
  {
    id: "standing_order",
    label: "Standing Order / Direct Debit",
    icon: <Repeat className="h-4 w-4" />,
    color: "#ec4899",
    suggestedFields: [
      { label: "Bank Name", value: "" },
      { label: "Account Number", value: "" },
      { label: "Reference Format", value: "" },
    ],
  },
  {
    id: "money_order",
    label: "Money Order",
    icon: <QrCode className="h-4 w-4" />,
    color: "#84cc16",
    suggestedFields: [
      { label: "Payable To", value: "" },
      { label: "Delivery Address", value: "" },
    ],
  },
  {
    id: "rtgs",
    label: "RTGS / Wire Transfer",
    icon: <Building2 className="h-4 w-4" />,
    color: "#14b8a6",
    suggestedFields: [
      { label: "Bank Name", value: "" },
      { label: "Account Name", value: "" },
      { label: "Account Number", value: "" },
      { label: "SWIFT/BIC Code", value: "" },
      { label: "Bank Address", value: "" },
    ],
  },
  {
    id: "other",
    label: "Other / Custom",
    icon: <HelpCircle className="h-4 w-4" />,
    color: "var(--color-text-secondary)",
    suggestedFields: [
      { label: "Detail 1", value: "" },
      { label: "Detail 2", value: "" },
    ],
  },
];

export const PaymentMethodsSection = () => {
  const { toast } = useToast();
  const paymentMethods = useQuery(api.paymentMethods.listPaymentMethods);
  const addPaymentMethod = useMutation(api.paymentMethods.addPaymentMethod);
  const deletePaymentMethod = useMutation(api.paymentMethods.deletePaymentMethod);
  const updatePaymentMethod = useMutation(api.paymentMethods.updatePaymentMethod);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [methodToDelete, setMethodToDelete] = useState<Id<"paymentMethods"> | null>(null);
  const [busyMethodId, setBusyMethodId] = useState<Id<"paymentMethods"> | null>(null);
  const [selectedType, setSelectedType] = useState<string>("bank_transfer");
  const [displayName, setDisplayName] = useState("");
  const [details, setDetails] = useState<DetailField[]>([]);

  const resetForm = () => {
    setDisplayName("");
    setSelectedType("bank_transfer");
    setDetails([]);
  };

  const handleTypeChange = (typeId: string) => {
    setSelectedType(typeId);
    const type = PAYMENT_TYPES.find((t) => t.id === typeId);
    if (type) {
      setDetails(type.suggestedFields.map((f) => ({ ...f })));
    }
  };

  const handleAddDetail = () => {
    setDetails((prev) => [...prev, { label: "", value: "" }]);
  };

  const handleRemoveDetail = (index: number) => {
    setDetails((prev) => prev.filter((_, i) => i !== index));
  };

  const handleDetailChange = (index: number, field: "label" | "value", newValue: string) => {
    setDetails((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: newValue };
      return updated;
    });
  };

  const handleAddMethod = async () => {
    if (!displayName.trim()) {
      toast({ title: "Display name required", description: "Please enter a display name for this payment method.", variant: "destructive" });
      return;
    }

    const filledDetails = details.filter((d) => d.label.trim() && d.value.trim());
    if (filledDetails.length === 0) {
      toast({ title: "At least one detail required", description: "Please fill in at least one detail field.", variant: "destructive" });
      return;
    }

    setIsLoading(true);
    try {
      await addPaymentMethod({
        type: selectedType,
        displayName: displayName.trim(),
        isDefault: (paymentMethods?.length || 0) === 0,
        details: filledDetails.map((d) => ({ label: d.label.trim(), value: d.value.trim() })),
      });
      toast({ title: "Payment method added", description: `${displayName} has been added successfully.` });
      setDialogOpen(false);
      resetForm();
    } catch {
      toast({ title: "Could not add payment method", description: "Failed to add payment method. Please try again.", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (methodId: Id<"paymentMethods">) => {
    setBusyMethodId(methodId);
    try {
      await deletePaymentMethod({ methodId });
      toast({ title: "Payment method removed" });
      setMethodToDelete(null);
    } catch {
      toast({ title: "Could not remove payment method", description: "Failed to remove payment method.", variant: "destructive" });
    } finally {
      setBusyMethodId(null);
    }
  };

  const handleSetDefault = async (methodId: Id<"paymentMethods">) => {
    setBusyMethodId(methodId);
    try {
      await updatePaymentMethod({ methodId, isDefault: true });
      toast({ title: "Default payment method updated" });
    } catch {
      toast({ title: "Could not update default", description: "Please try again.", variant: "destructive" });
    } finally {
      setBusyMethodId(null);
    }
  };

  const getMethodIcon = (type: string) => {
    const found = PAYMENT_TYPES.find((t) => t.id === type);
    return found?.icon || <CreditCard className="h-4 w-4" />;
  };

  const getMethodColor = (type: string) => {
    const found = PAYMENT_TYPES.find((t) => t.id === type);
    return found?.color || "var(--color-text-secondary)";
  };

  const getMethodLabel = (type: string) => {
    const found = PAYMENT_TYPES.find((t) => t.id === type);
    return found?.label || type;
  };

  const getDetailSummary = (methodDetails: DetailField[]) => {
    if (!methodDetails || methodDetails.length === 0) return "";
    const first = methodDetails[0];
    if (methodDetails.length === 1) return `${first.label}: ${first.value}`;
    return `${first.value}${methodDetails.length > 1 ? ` +${methodDetails.length - 1} more` : ""}`;
  };

  return (
    <>
      <div className="legal-panel legal-panel--static overflow-hidden">
        <div className="legal-panel-header">
          <div>
            <h3 className="text-sm font-semibold" style={{ color: "var(--color-text-primary)" }}>Payment methods</h3>
            <p className="text-xs mt-0.5" style={{ color: "var(--color-text-secondary)" }}>Payment instructions shown on client invoices.</p>
          </div>
          <Button onClick={() => { resetForm(); handleTypeChange("bank_transfer"); setDialogOpen(true); }} size="sm">
            <Plus className="h-4 w-4 mr-2" />Add method
          </Button>
        </div>
        <div className="legal-panel-body pt-0">
          {!paymentMethods || paymentMethods.length === 0 ? (
            <div className="text-center py-10 rounded-lg border border-dashed">
              <div className="h-12 w-12 rounded-full bg-[var(--color-bg)] flex items-center justify-center mx-auto mb-3">
                <CreditCard className="h-6 w-6" style={{ color: "var(--color-text-secondary)" }} />
              </div>
              <p className="text-sm font-medium" style={{ color: "var(--color-text-primary)" }}>No payment methods yet</p>
              <p className="text-xs mt-1" style={{ color: "var(--color-text-secondary)" }}>Add payment instructions for client invoices.</p>
            </div>
          ) : (
            <table className="w-full">
              <tbody>
                {paymentMethods.map((method) => (
                  <tr key={method._id} className="border-b border-[var(--color-border)] last:border-b-0">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div
                          className="h-10 w-10 rounded-lg flex items-center justify-center shrink-0"
                          style={{ backgroundColor: `${getMethodColor(method.type)}15`, color: getMethodColor(method.type) }}
                        >
                          {getMethodIcon(method.type)}
                        </div>
                        <div>
                          <div className="flex items-center gap-3">
                            <p className="font-medium text-sm" style={{ color: "var(--color-text-primary)" }}>{method.displayName}</p>
                            {method.isDefault && <Badge variant="secondary" className="font-normal">Default</Badge>}
                          </div>
                          <p className="text-xs mt-0.5" style={{ color: "var(--color-text-secondary)" }}>
                            {getMethodLabel(method.type)}
                            {method.details && method.details.length > 0 && ` · ${getDetailSummary(method.details)}`}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 w-48 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {!method.isDefault && (
                          <Button variant="outline" size="sm" onClick={() => handleSetDefault(method._id)} disabled={busyMethodId === method._id}>
                            {busyMethodId === method._id ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <><CheckCircle className="h-4 w-4 mr-2" />Default</>}
                          </Button>
                        )}
                        <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={() => setMethodToDelete(method._id)} disabled={method.isDefault || busyMethodId === method._id} aria-label={`Remove ${method.displayName}`}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add payment method</DialogTitle>
            <DialogDescription>Choose a payment type and fill in the details clients will see on invoices.</DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            {/* Payment Type Grid */}
            <div className="space-y-3">
              <Label>Payment type</Label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {PAYMENT_TYPES.map((type) => (
                  <button
                    key={type.id}
                    type="button"
                    className={`flex flex-col items-center gap-1.5 p-3 rounded-lg border-2 transition-all text-center ${
                      selectedType === type.id
                        ? "border-[var(--color-accent)] bg-[var(--color-accent)]/5"
                        : "border-[var(--color-border)] hover:border-[var(--color-accent)]/50"
                    }`}
                    onClick={() => handleTypeChange(type.id)}
                  >
                    <div style={{ color: type.color }}>{type.icon}</div>
                    <span className="text-xs font-medium" style={{ color: "var(--color-text-primary)" }}>{type.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Display Name */}
            <div className="space-y-3">
              <Label htmlFor="displayName">Display name *</Label>
              <Input
                id="displayName"
                placeholder="e.g., Main Business Account, Personal PayPal"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </div>

            {/* Detail Fields */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Payment details</Label>
                <Button type="button" variant="outline" size="sm" onClick={handleAddDetail} className="h-7 text-xs">
                  <Plus className="h-3 w-3 mr-1" />Add field
                </Button>
              </div>

              {details.map((detail, index) => (
                <div key={index} className="flex gap-3 items-start">
                  <div className="flex-1 space-y-1">
                    <Input
                      placeholder="Field label (e.g., Account Number)"
                      value={detail.label}
                      onChange={(e) => handleDetailChange(index, "label", e.target.value)}
                      className="h-8 text-sm"
                    />
                  </div>
                  <div className="flex-[2] space-y-1">
                    <Input
                      placeholder="Value"
                      value={detail.value}
                      onChange={(e) => handleDetailChange(index, "value", e.target.value)}
                      className="h-8 text-sm"
                    />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 shrink-0 mt-0 text-destructive hover:text-destructive"
                    onClick={() => handleRemoveDetail(index)}
                    disabled={details.length <= 1}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => { setDialogOpen(false); resetForm(); }}>Cancel</Button>
            <Button onClick={handleAddMethod} disabled={isLoading}>
              {isLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Add method
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!methodToDelete} onOpenChange={(open) => !open && setMethodToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove payment method?</AlertDialogTitle>
            <AlertDialogDescription>This removes the method from future invoices. Existing invoices are not changed.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => methodToDelete && handleDelete(methodToDelete)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Remove method</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
