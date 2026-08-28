/**
 * Notification Settings — persisted via Convex only.
 * Includes both firm-wide notification settings and per-user granular preferences.
 */

import { useState, useEffect } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Bell, Mail, MessageSquare, Calendar, FileText, Loader2, Sparkles, User, CreditCard, CheckCircle, AlertTriangle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { SettingsSectionLayout } from "./SettingsSectionLayout";

const FIRM_NOTIFICATION_OPTIONS = [
  { id: "emailNotifications" as const, icon: Mail, title: "Email notifications", description: "Receive important updates by email" },
  { id: "taskReminders" as const, icon: MessageSquare, title: "Task reminders", description: "Reminders for upcoming and overdue tasks" },
  { id: "appointmentReminders" as const, icon: Calendar, title: "Appointment reminders", description: "Alerts before scheduled appointments" },
  { id: "invoiceReminders" as const, icon: FileText, title: "Invoice reminders", description: "Notifications for unpaid or overdue invoices" },
  { id: "weeklyReports" as const, icon: Bell, title: "Weekly summary", description: "A weekly digest of firm activity" },
];

const NOTIFICATION_CATEGORIES = [
  { id: "appointmentConfirmation" as const, icon: Calendar, title: "Appointment Confirmation", description: "Email sent when an appointment is created" },
  { id: "appointmentReminder" as const, icon: Calendar, title: "Appointment Reminder", description: "24-hour reminder before appointments" },
  { id: "appointmentCancellation" as const, icon: Calendar, title: "Appointment Cancellation", description: "Notification when an appointment is cancelled" },
  { id: "invoiceCreated" as const, icon: CreditCard, title: "Invoice Created", description: "Email sent when a new invoice is created" },
  { id: "invoiceOverdue" as const, icon: AlertTriangle, title: "Invoice Overdue", description: "Reminder for overdue invoices" },
  { id: "paymentReceipt" as const, icon: CheckCircle, title: "Payment Receipt", description: "Receipt sent after payment is recorded" },
  { id: "taskUpcoming" as const, icon: MessageSquare, title: "Task Upcoming", description: "Reminder for tasks due soon" },
  { id: "taskOverdue" as const, icon: AlertTriangle, title: "Task Overdue", description: "Alert for overdue tasks" },
  { id: "caseUpdate" as const, icon: FileText, title: "Case Update", description: "Notification when case status changes" },
  { id: "clientWelcome" as const, icon: User, title: "Client Welcome", description: "Welcome email for new clients" },
  { id: "weeklyDigest" as const, icon: Bell, title: "Weekly Digest", description: "Weekly summary of firm activity" },
];

export const NotificationSettingsSection = () => {
  const { toast } = useToast();
  const settings = useQuery(api.settings.get);
  const notificationPrefs = useQuery(api.notificationPreferences.get);
  const updateNotificationSettings = useMutation(api.settings.updateNotificationSettings);
  const upsertNotificationPrefs = useMutation(api.notificationPreferences.upsert);

  const [firmNotifications, setFirmNotifications] = useState({
    emailNotifications: true,
    taskReminders: true,
    appointmentReminders: true,
    invoiceReminders: true,
    weeklyReports: false,
  });

  const [granularPrefs, setGranularPrefs] = useState<Record<string, boolean>>({
    appointmentConfirmation: true,
    appointmentReminder: true,
    appointmentCancellation: true,
    invoiceCreated: true,
    invoiceOverdue: true,
    paymentReceipt: true,
    taskUpcoming: true,
    taskOverdue: true,
    caseUpdate: true,
    clientWelcome: true,
    weeklyDigest: true,
  });

  const [useAiTemplates, setUseAiTemplates] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  useEffect(() => {
    if (settings) {
      setFirmNotifications({
        emailNotifications: settings.emailNotifications ?? true,
        taskReminders: settings.taskReminders ?? true,
        appointmentReminders: settings.appointmentReminders ?? true,
        invoiceReminders: settings.invoiceReminders ?? true,
        weeklyReports: settings.weeklyReports ?? false,
      });
    }
  }, [settings]);

  useEffect(() => {
    if (notificationPrefs) {
      const prefs: Record<string, boolean> = {};
      for (const cat of NOTIFICATION_CATEGORIES) {
        prefs[cat.id] =
          (notificationPrefs[cat.id as keyof typeof notificationPrefs] as boolean | undefined) ??
          true;
      }
      setGranularPrefs(prefs);
      setUseAiTemplates(notificationPrefs.useAiTemplates ?? true);
      setIsDirty(false);
    }
  }, [notificationPrefs]);

  const handleFirmToggle = (id: keyof typeof firmNotifications, checked: boolean) => {
    setFirmNotifications((n) => ({ ...n, [id]: checked }));
    setIsDirty(true);
  };

  const handleGranularToggle = (id: string, checked: boolean) => {
    setGranularPrefs((p) => ({ ...p, [id]: checked }));
    setIsDirty(true);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await Promise.all([
        updateNotificationSettings(firmNotifications),
        upsertNotificationPrefs({
          ...granularPrefs,
          useAiTemplates,
        }),
      ]);
      toast({ title: "Notification preferences saved" });
      setIsDirty(false);
    } catch (error) {
      console.error("Failed to save notification preferences:", error);
      toast({ title: "Could not save preferences", description: "Please try again.", variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SettingsSectionLayout
      title="Notifications"
      description="Choose which email alerts and reminders you receive. Changes apply after you save."
    >
      {/* Firm-wide notification settings */}
      <div className="legal-panel legal-panel--static overflow-hidden mb-6">
        <div className="legal-panel-header">
          <div>
            <h3 className="text-sm font-semibold" style={{ color: "var(--color-text-primary)" }}>Firm-wide email & alerts</h3>
            <p className="text-xs mt-0.5" style={{ color: "var(--color-text-secondary)" }}>Global notification settings for the firm.</p>
          </div>
        </div>
        <div className="legal-panel-body pt-0">
          <table className="w-full">
            <tbody>
              {FIRM_NOTIFICATION_OPTIONS.map((option) => {
                const Icon = option.icon;
                return (
                  <tr key={option.id} className="border-b border-[var(--color-border)] last:border-b-0">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="icon-box" style={{ width: "2rem", height: "2rem" }}>
                          <Icon className="h-4 w-4" aria-hidden />
                        </div>
                        <div>
                          <label htmlFor={option.id} className="text-sm font-medium cursor-pointer" style={{ color: "var(--color-text-primary)" }}>
                            {option.title}
                          </label>
                          <p className="text-xs mt-0.5" style={{ color: "var(--color-text-secondary)" }}>{option.description}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 w-24 text-right">
                      <Switch
                        id={option.id}
                        checked={firmNotifications[option.id]}
                        onCheckedChange={(checked) => handleFirmToggle(option.id, checked)}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Granular notification preferences */}
      <div className="legal-panel legal-panel--static overflow-hidden mb-6">
        <div className="legal-panel-header">
          <div>
            <h3 className="text-sm font-semibold" style={{ color: "var(--color-text-primary)" }}>Notification categories</h3>
            <p className="text-xs mt-0.5" style={{ color: "var(--color-text-secondary)" }}>Toggle individual notification types on or off.</p>
          </div>
        </div>
        <div className="legal-panel-body pt-0">
          <table className="w-full">
            <tbody>
              {NOTIFICATION_CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                return (
                  <tr key={cat.id} className="border-b border-[var(--color-border)] last:border-b-0">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="icon-box" style={{ width: "2rem", height: "2rem" }}>
                          <Icon className="h-4 w-4" aria-hidden />
                        </div>
                        <div>
                          <label htmlFor={cat.id} className="text-sm font-medium cursor-pointer" style={{ color: "var(--color-text-primary)" }}>
                            {cat.title}
                          </label>
                          <p className="text-xs mt-0.5" style={{ color: "var(--color-text-secondary)" }}>{cat.description}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 w-24 text-right">
                      <Switch
                        id={cat.id}
                        checked={granularPrefs[cat.id] ?? true}
                        onCheckedChange={(checked) => handleGranularToggle(cat.id, checked)}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* AI Templates toggle */}
      <div className="legal-panel legal-panel--static overflow-hidden">
        <div className="legal-panel-header">
          <div>
            <h3 className="text-sm font-semibold" style={{ color: "var(--color-text-primary)" }}>AI-powered templates</h3>
            <p className="text-xs mt-0.5" style={{ color: "var(--color-text-secondary)" }}>Use AI to generate personalized, professional email content.</p>
          </div>
          <div className="flex items-center gap-3">
            <Sparkles className="h-4 w-4" style={{ color: "var(--color-primary)" }} />
            <Switch
              id="useAiTemplates"
              checked={useAiTemplates}
              onCheckedChange={(checked) => { setUseAiTemplates(checked); setIsDirty(true); }}
            />
          </div>
        </div>
        <div className="legal-panel-body pt-0">
          <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
            When enabled, emails are generated using AI for a more personalized and professional tone.
            If AI generation fails, a static template is used as a fallback.
          </p>
        </div>
      </div>

      <div className="flex justify-end pt-4">
        <Button onClick={handleSave} disabled={isSaving || !isDirty}>
          {isSaving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          {isSaving ? "Saving..." : "Save preferences"}
        </Button>
      </div>
    </SettingsSectionLayout>
  );
};
