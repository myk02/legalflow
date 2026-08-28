import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { useActivityLogger } from "@/hooks/useActivityLogger";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar as CalendarIcon, CheckCircle2 } from "lucide-react";

const Intake = () => {
  const submitIntake = useMutation(api.intake.submitIntake);
  const { logCreate, logAction } = useActivityLogger("Intake");
  const [status, setStatus] = useState<"idle" | "submitting" | "submitted" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    practiceArea: "",
    details: "",
    preferredDate: "",
    preferredTime: "",
    source: "website",
  });

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("submitting");
    setError(null);

    try {
      let preferredStart: number | undefined;
      let preferredEnd: number | undefined;
      if (form.preferredDate && form.preferredTime) {
        const start = new Date(`${form.preferredDate}T${form.preferredTime}:00`);
        preferredStart = start.getTime();
        preferredEnd = preferredStart + 60 * 60 * 1000; // 1 hour slot
      }

      const leadId = await submitIntake({
        name: form.name,
        email: form.email,
        phone: form.phone || undefined,
        practiceArea: form.practiceArea || undefined,
        details: form.details || undefined,
        preferredStart,
        preferredEnd,
        source: form.source,
      });

      // Log lead creation
      logCreate("lead", leadId, form.name, {
        email: form.email,
        practiceArea: form.practiceArea,
        source: form.source,
      });

      setStatus("submitted");
    } catch (err: any) {
      const message = err?.message || "Failed to submit";
      setError(message);
      setStatus("error");
    }
  };

  if (status === "submitted") {
    return (
      <div className="min-h-screen flex items-center justify-center p-3">
        <Card className="max-w-lg w-full">
          <CardHeader>
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-6 w-6 text-green-600" />
              <CardTitle>Thank you!</CardTitle>
            </div>
            <CardDescription>
              Your information has been received. Our team will review and reach out shortly.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              If you need to add more details, reply to our email when we contact you.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-3">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle>Client Intake</CardTitle>
          <CardDescription>Please provide your details to get started.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium">Full Name</label>
                <Input
                  required
                  placeholder="Jane Doe"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div>
                <label className="text-sm font-medium">Email</label>
                <Input
                  type="email"
                  required
                  placeholder="jane@example.com"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium">Phone</label>
                <Input
                  placeholder="+1 555 0100"
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                />
              </div>
              <div>
                <label className="text-sm font-medium">Practice Area</label>
                <Select
                  value={form.practiceArea}
                  onValueChange={(v) => setForm((f) => ({ ...f, practiceArea: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a practice area" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="family">Family Law</SelectItem>
                    <SelectItem value="criminal">Criminal Law</SelectItem>
                    <SelectItem value="corporate">Corporate</SelectItem>
                    <SelectItem value="real_estate">Real Estate</SelectItem>
                    <SelectItem value="employment">Employment</SelectItem>
                    <SelectItem value="immigration">Immigration</SelectItem>
                    <SelectItem value="general">General Consultation</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <label className="text-sm font-medium">Briefly describe your matter</label>
              <Textarea
                rows={5}
                placeholder="Provide a brief description..."
                value={form.details}
                onChange={(e) => setForm((f) => ({ ...f, details: e.target.value }))}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium flex items-center gap-3"><CalendarIcon className="h-4 w-4" /> Preferred Date</label>
                <Input
                  type="date"
                  value={form.preferredDate}
                  onChange={(e) => setForm((f) => ({ ...f, preferredDate: e.target.value }))}
                />
              </div>
              <div>
                <label className="text-sm font-medium">Preferred Time</label>
                <Input
                  type="time"
                  value={form.preferredTime}
                  onChange={(e) => setForm((f) => ({ ...f, preferredTime: e.target.value }))}
                />
              </div>
            </div>

            {error && <p className="text-sm text-red-600">{error}</p>}

            <div className="flex justify-end">
              <Button type="submit" disabled={status === "submitting"}>
                {status === "submitting" ? "Submitting..." : "Submit"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default Intake;
