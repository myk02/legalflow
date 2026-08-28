/**
 * Client email workspace — pre-loaded client data, AI draft, send via Gmail.
 */

import { useEffect, useMemo, useState } from "react";
import { useAction, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Mail, Sparkles, Send } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const QUICK_PROMPTS = [
  {
    label: "Case status update",
    prompt:
      "Write a brief, professional email updating the client on their matter status. Reference their open matters and next steps.",
  },
  {
    label: "Check-in",
    prompt:
      "Write a friendly check-in email asking if they have questions and reminding them how to reach the firm.",
  },
  {
    label: "Document request",
    prompt:
      "Write a professional email requesting any outstanding documents needed for their matter.",
  },
  {
    label: "Meeting follow-up",
    prompt:
      "Write a follow-up email summarizing our recent conversation and listing agreed next actions.",
  },
] as const;

type Props = {
  gmailConnected: boolean;
  gmailUser: string | null;
};

export function ClientEmailWorkspace({ gmailConnected, gmailUser }: Props) {
  const { toast } = useToast();
  const clients = useQuery(api.clients.listWithMattersForEmail);
  const generateEmail = useAction(api.email.clientEmailAi.generateClientEmail);
  const sendEmail = useAction(api.email.actions.manualSendAndLog);

  const [selectedClientId, setSelectedClientId] = useState<string>("");
  const [selectedMatterId, setSelectedMatterId] = useState<string>("");
  const [userPrompt, setUserPrompt] = useState("");
  const [subject, setSubject] = useState("");
  const [html, setHtml] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const clientsLoading = clients === undefined;
  const hasClients = (clients?.length ?? 0) > 0;

  const selectedClient = useMemo(
    () => clients?.find((c) => c._id === selectedClientId),
    [clients, selectedClientId]
  );

  useEffect(() => {
    if (!clients?.length) return;
    if (!selectedClientId) {
      setSelectedClientId(clients[0]._id);
    }
  }, [clients, selectedClientId]);

  useEffect(() => {
    setSelectedMatterId("");
  }, [selectedClientId]);

  const handleGenerate = async () => {
    if (!selectedClientId) return;
    setIsGenerating(true);
    try {
      const result = await generateEmail({
        clientId: selectedClientId as Id<"clients">,
        userPrompt,
        matterId: selectedMatterId
          ? (selectedMatterId as Id<"matters">)
          : undefined,
      });
      setSubject(result.subject);
      setHtml(result.html);
      toast({ title: "Draft ready", description: "Review and edit before sending." });
    } catch (error) {
      toast({
        title: "Could not generate email",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSend = async () => {
    if (!selectedClient?.email) return;
    if (!gmailConnected) {
      toast({
        title: "Gmail not connected",
        description: "Connect Gmail above before sending.",
        variant: "destructive",
      });
      return;
    }
    if (!subject.trim() || !html.trim()) {
      toast({
        title: "Nothing to send",
        description: "Generate or write a subject and message first.",
        variant: "destructive",
      });
      return;
    }

    setIsSending(true);
    try {
      const result = await sendEmail({
        to: selectedClient.email,
        subject: subject.trim(),
        html: html.trim(),
        clientId: selectedClient._id,
        matterId: selectedMatterId
          ? (selectedMatterId as Id<"matters">)
          : undefined,
      });
      if (result.success) {
        toast({ title: "Email sent", description: `Sent to ${selectedClient.email}` });
        setUserPrompt("");
      } else {
        toast({
          title: "Send failed",
          description: result.message,
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Send failed",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle className="text-base flex items-center gap-3">
              <Mail className="h-4 w-4" />
              Client emails
            </CardTitle>
            <CardDescription>
              All clients are pre-loaded from your firm data. Use AI to draft personalized messages,
              then send from {gmailConnected && gmailUser ? gmailUser : "your connected Gmail"}.
            </CardDescription>
          </div>
          {!clientsLoading && (
            <Badge variant="secondary">{clients.length} clients</Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {!gmailConnected && (
          <Alert>
            <AlertDescription className="text-sm">
              Connect Gmail above to send. You can still generate drafts without Gmail connected.
            </AlertDescription>
          </Alert>
        )}

        {clientsLoading && (
          <div className="space-y-3">
            <div className="rounded-lg border p-3 space-y-3 animate-pulse">
              <div className="h-4 bg-muted rounded w-1/4"></div>
              <div className="h-8 bg-muted rounded w-1/2"></div>
              <div className="h-4 bg-muted rounded w-1/3"></div>
            </div>
            <div className="rounded-lg border p-3 space-y-3 animate-pulse">
              <div className="h-3 bg-muted rounded w-1/4"></div>
              <div className="h-20 bg-muted rounded"></div>
            </div>
          </div>
        )}

        {!clientsLoading && (
          <>
            {hasClients ? (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-3">
                    <Label>Client</Label>
                    <Select value={selectedClientId} onValueChange={setSelectedClientId}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a client" />
                      </SelectTrigger>
                      <SelectContent>
                        {clients.map((c) => (
                          <SelectItem key={c._id} value={c._id}>
                            {c.name} · {c.email}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {selectedClient && selectedClient.matters.length > 0 && (
                    <div className="space-y-3">
                      <Label>Matter (optional)</Label>
                      <Select
                        value={selectedMatterId || "__all__"}
                        onValueChange={(v) => setSelectedMatterId(v === "__all__" ? "" : v)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="All matters" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="__all__">All matters</SelectItem>
                          {selectedClient.matters.map((m) => (
                            <SelectItem key={m._id} value={m._id}>
                              {m.title} ({m.status})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>

                {selectedClient && (
                  <div className="rounded-lg border bg-muted/30 p-3 space-y-3 text-sm">
                    <p className="font-medium">Client profile (from your site)</p>
                    <dl className="grid gap-1 sm:grid-cols-2 text-muted-foreground">
                      <div>
                        <dt className="inline font-medium text-foreground">Email: </dt>
                        <dd className="inline">{selectedClient.email}</dd>
                      </div>
                      {selectedClient.phone && (
                        <div>
                          <dt className="inline font-medium text-foreground">Phone: </dt>
                          <dd className="inline">{selectedClient.phone}</dd>
                        </div>
                      )}
                      {selectedClient.company && (
                        <div>
                          <dt className="inline font-medium text-foreground">Company: </dt>
                          <dd className="inline">{selectedClient.company}</dd>
                        </div>
                      )}
                      {selectedClient.address && (
                        <div className="sm:col-span-2">
                          <dt className="inline font-medium text-foreground">Address: </dt>
                          <dd className="inline">{selectedClient.address}</dd>
                        </div>
                      )}
                      {selectedClient.notes && (
                        <div className="sm:col-span-2">
                          <dt className="inline font-medium text-foreground">Notes: </dt>
                          <dd className="inline">{selectedClient.notes}</dd>
                        </div>
                      )}
                      {selectedClient.matters.length > 0 && (
                        <div className="sm:col-span-2">
                          <dt className="font-medium text-foreground">Matters: </dt>
                          <dd className="mt-1 space-y-1">
                            {selectedClient.matters.map((m) => (
                              <span
                                key={m._id}
                                className="mr-2 inline-block rounded-md bg-background px-2 py-0.5 text-xs border"
                              >
                                {m.title} · {m.status}
                              </span>
                            ))}
                          </dd>
                        </div>
                      )}
                    </dl>
                  </div>
                )}

                <div className="space-y-3 border-t pt-6">
                  <h3 className="text-sm font-semibold flex items-center gap-3">
                    <Sparkles className="h-4 w-4" />
                    AI email composer
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Describe what you want to say. Nemotron 3 Nano Omni (via OpenRouter) drafts a subject and
                    message using this client&apos;s profile and matters.
                  </p>

                  <div className="flex flex-wrap gap-3">
                    {QUICK_PROMPTS.map((q) => (
                      <Button
                        key={q.label}
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setUserPrompt(q.prompt)}
                      >
                        {q.label}
                      </Button>
                    ))}
                  </div>

                  <Textarea
                    placeholder="e.g. Thank them for submitting documents and confirm we received everything for the Smith matter…"
                    value={userPrompt}
                    onChange={(e) => setUserPrompt(e.target.value)}
                    rows={4}
                    className="resize-y min-h-[100px]"
                  />

                  <Button
                    type="button"
                    onClick={handleGenerate}
                    disabled={isGenerating || !userPrompt.trim() || !selectedClientId}
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Generating…
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4 mr-2" />
                        Generate email
                      </>
                    )}
                  </Button>
                </div>

                {(subject || html) && (
                  <div className="space-y-3 border-t pt-6">
                    <h3 className="text-sm font-semibold">Draft</h3>
                    <div className="space-y-3">
                      <Label htmlFor="email-subject">Subject</Label>
                      <Input
                        id="email-subject"
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                      />
                    </div>
                    <div className="space-y-3">
                      <Label htmlFor="email-body">Message (HTML)</Label>
                      <Textarea
                        id="email-body"
                        value={html}
                        onChange={(e) => setHtml(e.target.value)}
                        rows={10}
                        className="font-mono text-xs resize-y"
                      />
                    </div>
                    <Button
                      type="button"
                      onClick={handleSend}
                      disabled={isSending || !gmailConnected || !selectedClient?.email}
                    >
                      {isSending ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Sending…
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4 mr-2" />
                          Send to {selectedClient?.email}
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </>
            ) : (
              <Alert>
                <AlertDescription className="text-sm">
                  Add clients in your firm directory to unlock personalized email drafting.
                </AlertDescription>
              </Alert>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
