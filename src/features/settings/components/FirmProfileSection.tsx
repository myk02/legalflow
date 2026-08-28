/**
 * Firm Profile Section
 */

import { useState, useEffect } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Save, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { PracticeAreasInput } from "./PracticeAreasInput";
import { SettingsSectionLayout } from "./SettingsSectionLayout";

export const FirmProfileSection = () => {
  const { toast } = useToast();
  const settings = useQuery(api.settings.get);
  const updateFirmProfile = useMutation(api.settings.updateFirmProfile);

  const [firm, setFirm] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    website: "",
  });
  const [practiceAreas, setPracticeAreas] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [saveStatus, setSaveStatus] = useState("");

  useEffect(() => {
    if (settings) {
      setFirm({
        name: settings.firmName || "",
        email: settings.firmEmail || "",
        phone: settings.firmPhone || "",
        address: settings.firmAddress || "",
        website: settings.firmWebsite || "",
      });
      setPracticeAreas(settings.practiceAreas || []);
      setIsDirty(false);
    }
  }, [settings]);

  const markDirty = () => setIsDirty(true);

  const handleSave = async () => {
    const email = firm.email.trim();
    const website = firm.website.trim();

    if (!firm.name.trim() || !firm.email.trim()) {
      toast({ title: "Required fields missing", description: "Firm name and email are required.", variant: "destructive" });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast({ title: "Invalid email address", description: "Enter a valid firm email before saving.", variant: "destructive" });
      return;
    }
    if (website && !/^https?:\/\/.+\..+/.test(website)) {
      toast({ title: "Invalid website URL", description: "Include the full URL, for example https://yourfirm.com.", variant: "destructive" });
      return;
    }

    setIsSaving(true);
    setSaveStatus("Saving firm profile");
    try {
      await updateFirmProfile({
        firmName: firm.name.trim(),
        firmEmail: email,
        firmPhone: firm.phone.trim() || undefined,
        firmAddress: firm.address.trim() || undefined,
        firmWebsite: website || undefined,
        practiceAreas,
      });
      toast({ title: "Firm profile saved" });
      setIsDirty(false);
      setSaveStatus("Firm profile saved");
    } catch {
      toast({ title: "Could not save profile", description: "Please try again.", variant: "destructive" });
      setSaveStatus("Could not save firm profile");
    } finally {
      setIsSaving(false);
    }
  };

  const TableRow = ({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) => (
    <tr className="border-b border-[var(--color-border)] last:border-b-0">
      <td className="py-3 px-4 w-1/3 align-top">
        <label className="text-sm font-medium" style={{ color: "var(--color-text-primary)" }}>
          {label}
          {required && <span className="text-[var(--color-danger)] ml-1">*</span>}
        </label>
      </td>
      <td className="py-3 px-4">{children}</td>
    </tr>
  );

  return (
    <SettingsSectionLayout
      title="Firm profile"
      description="Your firm's identity and contact details appear on invoices and client communications."
    >
      <div className="legal-panel legal-panel--static overflow-hidden">
        <div className="legal-panel-header">
          <div>
            <h3 className="text-sm font-semibold" style={{ color: "var(--color-text-primary)" }}>Business information</h3>
            <p className="text-xs mt-0.5" style={{ color: "var(--color-text-secondary)" }}>Legal name, contact details, and address.</p>
          </div>
        </div>
        <div className="legal-panel-body pt-0">
          <table className="w-full">
            <tbody>
              <TableRow label="Firm name" required>
                <Input
                  value={firm.name}
                  onChange={(e) => { setFirm((f) => ({ ...f, name: e.target.value })); markDirty(); }}
                  placeholder="Smith & Associates LLP"
                />
              </TableRow>
              <TableRow label="Email" required>
                <Input
                  type="email"
                  value={firm.email}
                  onChange={(e) => { setFirm((f) => ({ ...f, email: e.target.value })); markDirty(); }}
                  placeholder="contact@yourfirm.com"
                />
              </TableRow>
              <TableRow label="Phone">
                <Input
                  type="tel"
                  value={firm.phone}
                  onChange={(e) => { setFirm((f) => ({ ...f, phone: e.target.value })); markDirty(); }}
                  placeholder="+1 (555) 123-4567"
                />
              </TableRow>
              <TableRow label="Website">
                <Input
                  type="url"
                  value={firm.website}
                  onChange={(e) => { setFirm((f) => ({ ...f, website: e.target.value })); markDirty(); }}
                  placeholder="https://yourfirm.com"
                />
              </TableRow>
              <TableRow label="Business address">
                <Textarea
                  value={firm.address}
                  onChange={(e) => { setFirm((f) => ({ ...f, address: e.target.value })); markDirty(); }}
                  placeholder="Street, suite, city, state, ZIP"
                  rows={3}
                />
              </TableRow>
            </tbody>
          </table>
        </div>
      </div>

      <div className="legal-panel legal-panel--static overflow-hidden">
        <div className="legal-panel-header">
          <div>
            <h3 className="text-sm font-semibold" style={{ color: "var(--color-text-primary)" }}>Practice areas</h3>
            <p className="text-xs mt-0.5" style={{ color: "var(--color-text-secondary)" }}>Areas of law your firm handles.</p>
          </div>
        </div>
        <div className="legal-panel-body pt-0">
          <PracticeAreasInput
            value={practiceAreas}
            onChange={(areas) => { setPracticeAreas(areas); markDirty(); }}
            disabled={isSaving}
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 pt-2">
        <p className="text-sm" style={{ color: "var(--color-text-secondary)" }} aria-live="polite">{saveStatus}</p>
        <Button onClick={handleSave} disabled={isSaving || !isDirty}>
          {isSaving ? (
            <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Saving...</>
          ) : (
            <><Save className="h-4 w-4 mr-2" />Save changes</>
          )}
        </Button>
      </div>
    </SettingsSectionLayout>
  );
};
