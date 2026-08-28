/**
 * Billing Settings Section
 */

import { useState, useEffect } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Save, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { PaymentMethodsSection } from "./PaymentMethodsSection";
import { SettingsSectionLayout } from "./SettingsSectionLayout";

export const BillingSettingsSection = () => {
  const { toast } = useToast();
  const settings = useQuery(api.settings.get);
  const updateBillingSettings = useMutation(api.settings.updateBillingSettings);

  const [billing, setBilling] = useState({
    defaultRate: "350",
    taxRate: "0",
    currency: "USD",
    invoicePrefix: "INV",
    paymentTerms: "30",
  });
  const [isSaving, setIsSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  useEffect(() => {
    if (settings) {
      setBilling({
        defaultRate: settings.defaultHourlyRate?.toString() || "350",
        taxRate: settings.taxRate?.toString() || "0",
        currency: settings.currency || "USD",
        invoicePrefix: settings.invoicePrefix || "INV",
        paymentTerms: settings.paymentTerms?.toString() || "30",
      });
      setIsDirty(false);
    }
  }, [settings]);

  const update = (patch: Partial<typeof billing>) => {
    setBilling((b) => ({ ...b, ...patch }));
    setIsDirty(true);
  };

  const handleSave = async () => {
    const defaultHourlyRate = parseFloat(billing.defaultRate);
    const taxRate = parseFloat(billing.taxRate);
    const paymentTerms = parseInt(billing.paymentTerms, 10);
    const invoicePrefix = billing.invoicePrefix.trim().toUpperCase();

    if (!Number.isFinite(defaultHourlyRate) || defaultHourlyRate < 0) {
      toast({ title: "Invalid hourly rate", description: "Enter a valid rate of 0 or higher.", variant: "destructive" });
      return;
    }
    if (!Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100) {
      toast({ title: "Invalid tax rate", description: "Tax rate must be between 0 and 100.", variant: "destructive" });
      return;
    }
    if (!invoicePrefix) {
      toast({ title: "Invoice prefix required", description: "Enter a short prefix for generated invoice numbers.", variant: "destructive" });
      return;
    }

    setIsSaving(true);
    try {
      await updateBillingSettings({ defaultHourlyRate, taxRate, currency: billing.currency, invoicePrefix, paymentTerms: Number.isFinite(paymentTerms) ? paymentTerms : 0 });
      toast({ title: "Billing settings saved" });
      setBilling((current) => ({ ...current, invoicePrefix }));
      setIsDirty(false);
    } catch {
      toast({ title: "Could not save settings", description: "Please try again.", variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  const TableRow = ({ label, children, note }: { label: string; children: React.ReactNode; note?: string }) => (
    <tr className="border-b border-[var(--color-border)] last:border-b-0">
      <td className="py-3 px-4 w-1/3 align-top">
        <label className="text-sm font-medium" style={{ color: "var(--color-text-primary)" }}>{label}</label>
        {note && <p className="text-xs mt-1" style={{ color: "var(--color-text-secondary)" }}>{note}</p>}
      </td>
      <td className="py-3 px-4">{children}</td>
    </tr>
  );

  return (
    <SettingsSectionLayout
      title="Billing & invoicing"
      description="Default rates and invoice defaults used when creating new bills."
    >
      <div className="legal-panel legal-panel--static overflow-hidden">
        <div className="legal-panel-header">
          <h3 className="text-sm font-semibold" style={{ color: "var(--color-text-primary)" }}>Rates & currency</h3>
        </div>
        <div className="legal-panel-body pt-0">
          <table className="w-full">
            <tbody>
              <TableRow label="Default hourly rate">
                <Input type="number" min="0" step="0.01" value={billing.defaultRate} onChange={(e) => update({ defaultRate: e.target.value })} />
              </TableRow>
              <TableRow label="Tax rate (%)">
                <Input type="number" min="0" max="100" step="0.01" value={billing.taxRate} onChange={(e) => update({ taxRate: e.target.value })} />
              </TableRow>
              <TableRow label="Currency">
                <Select value={billing.currency} onValueChange={(v) => update({ currency: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="USD">USD ($)</SelectItem>
                    <SelectItem value="EUR">EUR (€)</SelectItem>
                    <SelectItem value="GBP">GBP (£)</SelectItem>
                    <SelectItem value="KES">KES (KSh)</SelectItem>
                    <SelectItem value="CAD">CAD ($)</SelectItem>
                    <SelectItem value="AUD">AUD ($)</SelectItem>
                  </SelectContent>
                </Select>
              </TableRow>
            </tbody>
          </table>
        </div>
      </div>

      <div className="legal-panel legal-panel--static overflow-hidden">
        <div className="legal-panel-header">
          <div>
            <h3 className="text-sm font-semibold" style={{ color: "var(--color-text-primary)" }}>Invoice defaults</h3>
            <p className="text-xs mt-0.5" style={{ color: "var(--color-text-secondary)" }}>Applied to newly generated invoices.</p>
          </div>
        </div>
        <div className="legal-panel-body pt-0">
          <table className="w-full">
            <tbody>
              <TableRow label="Invoice prefix" note={`Example: ${billing.invoicePrefix}-00001`}>
                <Input value={billing.invoicePrefix} onChange={(e) => update({ invoicePrefix: e.target.value })} maxLength={10} />
              </TableRow>
              <TableRow label="Payment terms">
                <Select value={billing.paymentTerms} onValueChange={(v) => update({ paymentTerms: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">Due on receipt</SelectItem>
                    <SelectItem value="7">Net 7 days</SelectItem>
                    <SelectItem value="15">Net 15 days</SelectItem>
                    <SelectItem value="30">Net 30 days</SelectItem>
                    <SelectItem value="45">Net 45 days</SelectItem>
                    <SelectItem value="60">Net 60 days</SelectItem>
                    <SelectItem value="90">Net 90 days</SelectItem>
                  </SelectContent>
                </Select>
              </TableRow>
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <Button onClick={handleSave} disabled={isSaving || !isDirty}>
          {isSaving ? (
            <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Saving...</>
          ) : (
            <><Save className="h-4 w-4 mr-2" />Save billing settings</>
          )}
        </Button>
      </div>

      <PaymentMethodsSection />
    </SettingsSectionLayout>
  );
};
