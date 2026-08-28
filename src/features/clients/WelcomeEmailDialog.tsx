import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAction } from "convex/react";
import { api } from "@convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Mail, Send, Loader2, ArrowRight } from "lucide-react";
import type { Id } from "@convex/_generated/dataModel";
import DOMPurify from "dompurify";

export interface NewClientWelcome {
  clientId: string;
  fullName: string;
  to: string;
  subject: string;
  html: string;
  matterType: string;
}

interface WelcomeEmailDialogProps {
  welcome: NewClientWelcome | null;
  onClose: () => void;
}

const WelcomeEmailDialog = ({ welcome, onClose }: WelcomeEmailDialogProps) => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const sendEmail = useAction(api.email.actions.manualSendAndLog);
  const [subject, setSubject] = useState("");
  const [html, setHtml] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (welcome) {
      setSubject(welcome.subject);
      setHtml(welcome.html);
    }
  }, [welcome]);

  const handleSend = async () => {
    if (!welcome) return;
    setSending(true);
    try {
      const result = await sendEmail({
        to: welcome.to,
        subject: subject.trim(),
        html,
        clientId: welcome.clientId as Id<"clients">,
      });
      if (result.success) {
        toast({
          title: "Welcome email sent",
          description: `Sent to ${welcome.to}`,
        });
        onClose();
      } else {
        toast({
          title: "Send failed",
          description: result.message ?? "Failed to send welcome email.",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Send failed",
        description: error instanceof Error ? error.message : "Failed to send email",
        variant: "destructive",
      });
    } finally {
      setSending(false);
    }
  };

  const handleSkip = () => {
    if (!welcome) return;
    onClose();
    navigate(`/matters/new?clientId=${welcome.clientId}`);
  };

  return (
    <Dialog open={!!welcome} onOpenChange={(open) => {
      if (!open && !sending) onClose();
    }}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3 text-xl">
            <Mail className="h-5 w-5 text-primary" />
            Welcome Email for {welcome?.fullName}
          </DialogTitle>
          <DialogDescription>
            Review and send the AI-generated welcome email, or skip to create a matter.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-4">
          {welcome && (
            <div className="rounded-lg border border-blue-200 bg-blue-50/50 p-3 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-blue-800">New Client</span>
                <span className="text-xs text-blue-600 bg-blue-100 px-2 py-0.5 rounded-full">
                  {welcome.matterType}
                </span>
              </div>
              <p className="text-lg font-semibold text-blue-900">{welcome.fullName}</p>
              <p className="text-sm text-blue-700">{welcome.to}</p>
            </div>
          )}

          <div className="space-y-3">
            <label className="text-sm font-medium">Subject Line</label>
            <Input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Email subject"
            />
          </div>

          <div className="space-y-3">
            <label className="text-sm font-medium">Email Content</label>
            <div className="rounded-md border">
              <div className="flex items-center gap-3 border-b bg-muted/30 px-3 py-2">
                <span className="text-xs font-medium text-muted-foreground">Preview</span>
              </div>
              <div className="p-3 max-h-64 overflow-y-auto">
                <div
                  className="prose prose-sm max-w-none"
                  dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(html) }}
                />
              </div>
            </div>
            <details className="group">
              <summary className="text-xs text-muted-foreground cursor-pointer hover:text-foreground">
                Edit HTML
              </summary>
              <Textarea
                value={html}
                onChange={(e) => setHtml(e.target.value)}
                rows={8}
                className="mt-2 font-mono text-sm"
              />
            </details>
          </div>
        </div>

        <DialogFooter className="flex items-center justify-between sm:justify-between gap-3">
          <Button
            variant="outline"
            onClick={handleSkip}
            disabled={sending}
            className="gap-3"
          >
            Skip → Create Matter
            <ArrowRight className="h-4 w-4" />
          </Button>
          <div className="flex items-center gap-3">
            <Button variant="outline" onClick={onClose} disabled={sending}>
              Later
            </Button>
            <Button onClick={handleSend} disabled={sending || !subject.trim() || !html.trim()}>
              {sending ? (
                <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Sending...</>
              ) : (
                <><Send className="h-4 w-4 mr-2" /> Send Welcome Email</>
              )}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default WelcomeEmailDialog;
