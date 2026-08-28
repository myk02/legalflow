import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useNavigate, useParams } from "react-router-dom";
import { LegalPageShell } from "@/components/layout/LegalPageShell";
import { Plus, X, Save, Calendar } from "lucide-react";
import { Id } from "@convex/_generated/dataModel";

const SCHEDULE_OPTIONS = [
  { value: "daily", label: "Daily at 8:00 AM" },
  { value: "weekly", label: "Weekly (Monday at 8:00 AM)" },
  { value: "monthly", label: "Monthly (1st at 8:00 AM)" },
];

const FORMAT_OPTIONS = [
  { value: "pdf", label: "PDF" },
  { value: "excel", label: "Excel" },
  { value: "csv", label: "CSV" },
];

export function ReportScheduler() {
  const navigate = useNavigate();
  const { reportId } = useParams<{ reportId: string }>();

  const [schedule, setSchedule] = useState("weekly");
  const [recipients, setRecipients] = useState<string[]>([]);
  const [newRecipient, setNewRecipient] = useState("");
  const [format, setFormat] = useState("pdf");
  const [isActive, setIsActive] = useState(true);

  const report = useQuery(
    api.reports.builder.get,
    reportId ? { reportId: reportId as Id<"customReports"> } : "skip"
  );

  const createSchedule = useMutation(api.reports.scheduler.create);

  const handleAddRecipient = () => {
    const email = newRecipient.trim();
    if (!email) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error("Please enter a valid email address");
      return;
    }
    if (recipients.includes(email)) {
      toast.error("Email already added");
      return;
    }
    setRecipients([...recipients, email]);
    setNewRecipient("");
  };

  const handleRemoveRecipient = (email: string) => {
    setRecipients(recipients.filter((r) => r !== email));
  };

  const handleSave = async () => {
    if (!reportId) return;
    if (recipients.length === 0) {
      toast.error("Please add at least one recipient");
      return;
    }
    try {
      await createSchedule({
        reportId: reportId as Id<"customReports">,
        schedule,
        recipients,
        format,
        isActive,
      });
      toast.success("Report scheduled successfully!");
      navigate("/reports/library");
    } catch (error) {
      toast.error("Failed to schedule report");
      console.error(error);
    }
  };

  if (!report) {
    return (
      <LegalPageShell
        className="legal-emerald"
        title="Schedule report"
        description="Loading…"
        icon={Calendar}
        back={{ label: "Reports", href: "/reports/library" }}
      >
        <p style={{ color: "var(--color-text-secondary)" }}>Loading…</p>
      </LegalPageShell>
    );
  }

  return (
    <LegalPageShell
      className="legal-emerald"
      title="Schedule report"
      description={report.name}
      icon={Calendar}
      back={{ label: "Reports", href: "/reports/library" }}
    >
      <Card className="legal-panel legal-panel--static border-0 shadow-none max-w-xl">
        <CardHeader>
          <CardTitle className="text-sm font-semibold">Delivery settings</CardTitle>
          <CardDescription>Email this report on a recurring schedule</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="space-y-2">
            <Label>Schedule</Label>
            <Select value={schedule} onValueChange={setSchedule}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SCHEDULE_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Format</Label>
            <Select value={format} onValueChange={setFormat}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FORMAT_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Recipients</Label>
            <div className="flex gap-2">
              <Input
                placeholder="Email address"
                value={newRecipient}
                onChange={(e) => setNewRecipient(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddRecipient()}
              />
              <Button type="button" variant="outline" onClick={handleAddRecipient}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            {recipients.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {recipients.map((email) => (
                  <Badge key={email} variant="secondary" className="gap-1">
                    {email}
                    <X className="h-3 w-3 cursor-pointer" onClick={() => handleRemoveRecipient(email)} />
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4"
            />
            Schedule is active
          </label>

          <div className="flex gap-2 pt-2">
            <Button variant="outline" className="legal-btn-outline" onClick={() => navigate("/reports/library")}>
              Cancel
            </Button>
            <Button className="legal-btn-primary border-0" onClick={handleSave}>
              <Save className="h-4 w-4 mr-2" />
              Save schedule
            </Button>
          </div>
        </CardContent>
      </Card>
    </LegalPageShell>
  );
}

export default ReportScheduler;

