import { useEffect, useMemo, useState } from "react";
import { api } from "@convex/_generated/api";
import { useAction } from "convex/react";
import DOMPurify from "dompurify";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/sonner";
import { Loader2 } from "lucide-react";

export type GuidedEmailDefaults = {
  to?: string;
  subject?: string;
  html?: string;
};

export type GuidedEmailContext = {
  clientId?: string;
  matterId?: string;
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description?: string;
  defaults?: GuidedEmailDefaults;
  context?: GuidedEmailContext;
  /** optional callback after a successful send */
  onSent?: (result: { communicationLogId: string }) => void;
  /** If true, automatically send the email on mount */
  autoSend?: boolean;
};

type Step = "recipients" | "compose" | "preview";

const normalizeEmail = (value: string) => value.trim();
const isValidEmail = (email: string) => /.+@.+\..+/.test(email);

export function GuidedEmailComposerDialog({
  open,
  onOpenChange,
  title = "Send Email",
  description = "Follow the steps to review and send this email.",
  defaults,
  context,
  onSent,
  autoSend = false,
}: Props) {
  const [step, setStep] = useState<Step>("recipients");
  const [to, setTo] = useState(defaults?.to ?? "");
  const [subject, setSubject] = useState(defaults?.subject ?? "");
  const [html, setHtml] = useState(defaults?.html ?? "");
  const [isSending, setIsSending] = useState(false);
  const [hasAutoSent, setHasAutoSent] = useState(false);

  const send = useAction(api.email.actions.manualSendAndLog);

  // Auto-send functionality
  useEffect(() => {
    if (open && autoSend && !hasAutoSent && defaults?.to && defaults?.subject && defaults?.html) {
      const autoSendEmail = async () => {
        // Skip recipients step and go directly to sending
        setStep("compose");
        
        // Give a brief moment for UI to update
        setTimeout(async () => {
          try {
            setIsSending(true);
            const result = await send({
              to: normalizeEmail(defaults.to!),
              subject: defaults.subject!.trim(),
              html: defaults.html!,
              clientId: context?.clientId as any,
              matterId: context?.matterId as any,
            });

            if (result.success) {
              toast.success("Welcome email sent automatically!");
              onSent?.({ communicationLogId: result.communicationLogId });
              setHasAutoSent(true);
              onOpenChange(false);
            } else {
              // Check if it's a Gmail configuration issue
              const errorMessage = result.message || "";
              if (errorMessage.includes("Gmail not configured") || 
                  errorMessage.includes("Gmail in Settings")) {
                toast.error("Gmail not configured. Please connect Gmail in Settings > Integrations first.", {
                  duration: 8000,
                });
              } else {
                toast.error(result.message ?? "Failed to auto-send email. Please try manually.");
              }
              setStep("recipients");
            }
          } catch (e: any) {
            const errorMessage = e?.message || "";
            if (errorMessage.includes("Gmail not configured") || 
                errorMessage.includes("Gmail in Settings")) {
              toast.error("Gmail not configured. Please connect Gmail in Settings > Integrations first.", {
                duration: 8000,
              });
            } else {
              toast.error(e?.message ?? "Failed to auto-send email. Please try manually.");
            }
            setStep("recipients");
          } finally {
            setIsSending(false);
          }
        }, 500);
      };

      autoSendEmail();
    }
  }, [open, autoSend, hasAutoSent, defaults, context, send, onSent, onOpenChange]);

  // Update state when defaults change
  useEffect(() => {
    if (open) {
      setTo(defaults?.to ?? "");
      setSubject(defaults?.subject ?? "");
      setHtml(defaults?.html ?? "");
      setStep("recipients");
      setHasAutoSent(false);
    }
  }, [open, defaults]);

  const errors = useMemo(() => {
    const e: { to?: string; subject?: string; html?: string } = {};
    if (!normalizeEmail(to) || !isValidEmail(normalizeEmail(to))) e.to = "Enter a valid recipient email";
    if (!subject.trim()) e.subject = "Subject is required";
    if (!html.trim()) e.html = "Email content is required";
    return e;
  }, [to, subject, html]);

  const canGoNext =
    (step === "recipients" && !errors.to) ||
    (step === "compose" && !errors.to && !errors.subject && !errors.html) ||
    step === "preview";

  const goNext = () => {
    if (!canGoNext) return;
    if (step === "recipients") setStep("compose");
    else if (step === "compose") setStep("preview");
  };

  const goBack = () => {
    if (step === "preview") setStep("compose");
    else if (step === "compose") setStep("recipients");
  };

  const reset = () => {
    setStep("recipients");
    setTo(defaults?.to ?? "");
    setSubject(defaults?.subject ?? "");
    setHtml(defaults?.html ?? "");
  };

  const handleClose = (nextOpen: boolean) => {
    onOpenChange(nextOpen);
    if (!nextOpen) reset();
  };

  const handleSend = async () => {
    if (errors.to || errors.subject || errors.html) {
      toast.error("Please fix the errors before sending");
      return;
    }

    try {
      setIsSending(true);
      const result = await send({
        to: normalizeEmail(to),
        subject: subject.trim(),
        html,
        clientId: context?.clientId as any,
        matterId: context?.matterId as any,
      });

      if (!result.success) {
        toast.error(result.message ?? "Failed to send email");
        return;
      }

      toast.success("Email sent");
      onSent?.({ communicationLogId: result.communicationLogId });
      handleClose(false);
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to send email");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className={step === "recipients" ? "text-foreground" : ""}>1. Recipient</span>
          <span aria-hidden>→</span>
          <span className={step === "compose" ? "text-foreground" : ""}>2. Compose</span>
          <span aria-hidden>→</span>
          <span className={step === "preview" ? "text-foreground" : ""}>3. Preview</span>
        </div>

        {step === "recipients" && (
          <div className="space-y-2">
            <label className="text-sm font-medium">To</label>
            <Input
              value={to}
              onChange={(e) => setTo(e.target.value)}
              placeholder="client@example.com"
              autoFocus
            />
            {errors.to && <p className="text-sm text-destructive">{errors.to}</p>}
          </div>
        )}

        {step === "compose" && (
          <div className="space-y-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">To</label>
              <Input value={to} onChange={(e) => setTo(e.target.value)} />
              {errors.to && <p className="text-sm text-destructive">{errors.to}</p>}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Subject</label>
              <Input value={subject} onChange={(e) => setSubject(e.target.value)} />
              {errors.subject && <p className="text-sm text-destructive">{errors.subject}</p>}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Message (HTML allowed)</label>
              <Textarea
                value={html}
                onChange={(e) => setHtml(e.target.value)}
                rows={10}
                placeholder="Write your email..."
              />
              {errors.html && <p className="text-sm text-destructive">{errors.html}</p>}
            </div>
          </div>
        )}

        {step === "preview" && (
          <div className="space-y-2">
            <div className="rounded-md border p-2">
              <div className="text-sm"><span className="font-medium">To:</span> {normalizeEmail(to)}</div>
              <div className="text-sm"><span className="font-medium">Subject:</span> {subject.trim()}</div>
            </div>

            <div className="rounded-md border p-2">
              <div className="text-sm font-medium mb-2">Preview</div>
              <div
                className="prose prose-sm max-w-none"
                dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(html) }}
              />
            </div>
          </div>
        )}

        <DialogFooter>
          <div className="flex w-full items-center justify-between">
            {step !== "compose" && (
              <Button variant="ghost" onClick={goBack} disabled={step === "recipients" || isSending}>
                Back
              </Button>
            )}

            <div className="flex items-center gap-2">
              {isSending ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>{autoSend ? "Sending welcome email..." : "Sending..."}</span>
                </div>
              ) : step === "preview" ? (
                <Button onClick={handleSend} disabled={isSending}>
                  Send Email
                </Button>
              ) : (
                <Button onClick={goNext} disabled={!canGoNext || isSending}>
                  Next
                </Button>
              )}
            </div>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
