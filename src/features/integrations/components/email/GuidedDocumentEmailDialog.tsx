import { useMemo, useState } from "react";
import { api } from "@convex/_generated/api";
import { useAction } from "convex/react";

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
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "@/components/ui/sonner";

type Step = "recipient" | "details" | "preview";

const normalizeEmail = (value: string) => value.trim();
const isValidEmail = (email: string) => /.+@.+\..+/.test(email);

export type GuidedDocumentEmailDefaults = {
  recipientEmail?: string;
  recipientName?: string;
  message?: string;
  attachPDF?: boolean;
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  documentName: string;
  documentContent: string;
  clientId?: string;
  matterId?: string;
  defaults?: GuidedDocumentEmailDefaults;
  onSent?: () => void;
};

export function GuidedDocumentEmailDialog({
  open,
  onOpenChange,
  documentName,
  documentContent,
  clientId,
  matterId,
  defaults,
  onSent,
}: Props) {
  const [step, setStep] = useState<Step>("recipient");
  const [recipientEmail, setRecipientEmail] = useState(defaults?.recipientEmail ?? "");
  const [recipientName, setRecipientName] = useState(defaults?.recipientName ?? "");
  const [message, setMessage] = useState(defaults?.message ?? "");
  const [attachPDF, setAttachPDF] = useState(defaults?.attachPDF ?? true);
  const [isSending, setIsSending] = useState(false);

  const sendGeneratedDocument = useAction(api.email.sendDocument.sendGeneratedDocument);

  const errors = useMemo(() => {
    const e: { recipientEmail?: string; recipientName?: string } = {};
    if (!normalizeEmail(recipientEmail) || !isValidEmail(normalizeEmail(recipientEmail))) {
      e.recipientEmail = "Enter a valid recipient email";
    }
    if (!recipientName.trim()) e.recipientName = "Recipient name is required";
    return e;
  }, [recipientEmail, recipientName]);

  const canGoNext =
    (step === "recipient" && !errors.recipientEmail) ||
    (step === "details" && !errors.recipientEmail && !errors.recipientName) ||
    step === "preview";

  const goNext = () => {
    if (!canGoNext) return;
    if (step === "recipient") setStep("details");
    else if (step === "details") setStep("preview");
  };

  const goBack = () => {
    if (step === "preview") setStep("details");
    else if (step === "details") setStep("recipient");
  };

  const reset = () => {
    setStep("recipient");
    setRecipientEmail(defaults?.recipientEmail ?? "");
    setRecipientName(defaults?.recipientName ?? "");
    setMessage(defaults?.message ?? "");
    setAttachPDF(defaults?.attachPDF ?? true);
  };

  const handleClose = (nextOpen: boolean) => {
    onOpenChange(nextOpen);
    if (!nextOpen) reset();
  };

  const handleSend = async () => {
    if (errors.recipientEmail || errors.recipientName) {
      toast.error("Please fix the errors before sending");
      return;
    }

    try {
      setIsSending(true);
      const result = await sendGeneratedDocument({
        recipientEmail: normalizeEmail(recipientEmail),
        recipientName: recipientName.trim(),
        documentName,
        documentContent,
        message: message.trim() ? message.trim() : undefined,
        attachPDF,
        clientId: clientId as any,
        matterId: matterId as any,
      });

      if (!result?.success) {
        toast.error(result?.message ?? "Failed to send email");
        return;
      }

      toast.success("Email sent");
      onSent?.();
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
          <DialogTitle>Send Document Email</DialogTitle>
          <DialogDescription>Review recipient and options, then confirm to send.</DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className={step === "recipient" ? "text-foreground" : ""}>1. Recipient</span>
          <span aria-hidden>→</span>
          <span className={step === "details" ? "text-foreground" : ""}>2. Details</span>
          <span aria-hidden>→</span>
          <span className={step === "preview" ? "text-foreground" : ""}>3. Preview</span>
        </div>

        {step === "recipient" && (
          <div className="space-y-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">Recipient email</label>
              <Input
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
                placeholder="client@example.com"
                autoFocus
              />
              {errors.recipientEmail && <p className="text-sm text-destructive">{errors.recipientEmail}</p>}
            </div>
          </div>
        )}

        {step === "details" && (
          <div className="space-y-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">Recipient name</label>
              <Input value={recipientName} onChange={(e) => setRecipientName(e.target.value)} placeholder="John Doe" />
              {errors.recipientName && <p className="text-sm text-destructive">{errors.recipientName}</p>}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Message (optional)</label>
              <Textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={6} />
            </div>

            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={attachPDF} onCheckedChange={(v) => setAttachPDF(Boolean(v))} />
              Attach as PDF
            </label>
          </div>
        )}

        {step === "preview" && (
          <div className="space-y-2">
            <div className="rounded-md border p-2 text-sm">
              <div><span className="font-medium">To:</span> {normalizeEmail(recipientEmail)} ({recipientName.trim() || "—"})</div>
              <div><span className="font-medium">Subject:</span> Document: {documentName}</div>
              <div><span className="font-medium">Attachment:</span> {attachPDF ? "PDF" : "None"}</div>
            </div>

            {message.trim() && (
              <div className="rounded-md border p-2">
                <div className="text-sm font-medium mb-2">Personal message</div>
                <div className="text-sm whitespace-pre-wrap">{message.trim()}</div>
              </div>
            )}

            <div className="rounded-md border p-2">
              <div className="text-sm font-medium mb-2">Document preview (truncated)</div>
              <pre className="text-xs max-h-64 overflow-auto whitespace-pre-wrap">{documentContent.slice(0, 2000)}{documentContent.length > 2000 ? "…" : ""}</pre>
            </div>
          </div>
        )}

        <DialogFooter>
          <div className="flex w-full items-center justify-between">
            <Button variant="ghost" onClick={goBack} disabled={step === "recipient" || isSending}>
              Back
            </Button>

            {step !== "preview" ? (
              <Button onClick={goNext} disabled={!canGoNext || isSending}>
                Next
              </Button>
            ) : (
              <Button onClick={handleSend} disabled={isSending}>
                {isSending ? "Sending..." : "Send Email"}
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
