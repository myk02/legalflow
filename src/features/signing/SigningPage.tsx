import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { SendForSignatureDialog } from "./components/SendForSignatureDialog";
import {
  Pen,
  FileSignature,
  Clock,
  XCircle,
  Send,
  RefreshCw,
  ScrollText,
  ShieldCheck,
  ShieldAlert,
} from "lucide-react";
import { format } from "date-fns";
import { motion, MotionConfig, type Variants } from "framer-motion";
import type { Id } from "@convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { LegalPageShell } from "@/components/layout/LegalPageShell";
import { useToast } from "@/components/ui/use-toast";

const containerVariants: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.06, delayChildren: 0.05 },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: [0.21, 0.47, 0.32, 0.98] },
  },
};

const AUDIT_EVENT_LABELS: Record<string, string> = {
  request_created: "Request created",
  request_sent: "Request sent",
  request_email_sent: "Invitation email delivered",
  source_generated_document: "Source: generated document",
  document_sealed: "Document sealed (SHA-256)",
  reminder_sent: "Reminder sent",
  document_viewed: "Document viewed by signer",
  consent_captured: "ESIGN consent captured",
  document_signed: "Signed",
  document_declined: "Declined",
  request_cancelled: "Request cancelled",
  request_expired: "Request expired",
  integrity_verified: "Integrity verified",
};

const statusConfig: Record<string, { label: string; color: string; icon: typeof FileSignature }> = {
  pending: { label: "Draft", color: "text-muted-foreground bg-muted", icon: FileSignature },
  sent: { label: "Awaiting Signature", color: "text-blue-500 bg-blue-500/10", icon: Send },
  viewed: { label: "Viewed", color: "text-amber-500 bg-amber-500/10", icon: Clock },
  signed: { label: "Signed", color: "text-emerald-500 bg-emerald-500/10", icon: Pen },
  declined: { label: "Declined", color: "text-red-500 bg-red-500/10", icon: XCircle },
  expired: { label: "Expired", color: "text-muted-foreground bg-muted", icon: Clock },
};

const STATUS_FILTERS = ["all", "sent", "viewed", "signed", "declined"] as const;
type StatusFilter = (typeof STATUS_FILTERS)[number];

const SigningPage = () => {
  const [sendDialogOpen, setSendDialogOpen] = useState(false);
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const requests = useQuery(api.esignatures.list, { status: filter === "all" ? undefined : filter });
  const stats = useQuery(api.esignatures.stats);
  const documents = useQuery(api.documents.list);
  const generatedDocuments = useQuery(api.documentGeneration.list, {});
  const matters = useQuery(api.matters.listActive);
  const clients = useQuery(api.clients.list);
  const sendForSignature = useMutation(api.esignatures.send);
  const sendGeneratedForSignature = useMutation(api.esignatures.sendGenerated);
  const sendReminder = useMutation(api.esignatures.sendReminder);
  const cancelRequest = useMutation(api.esignatures.cancel);
  const verifyIntegrityAction = useMutation(api.esignatureIntegrity.verify);
  const { toast } = useToast();

  const handleSend = async (data: {
    documentId?: Id<"documents">;
    generatedDocumentId?: Id<"generatedDocuments">;
    documentName: string;
    matterId?: Id<"matters">;
    clientId?: Id<"clients">;
    recipientName: string;
    recipientEmail: string;
    message?: string;
  }) => {
    try {
      if (data.generatedDocumentId) {
        await sendGeneratedForSignature({
          generatedDocumentId: data.generatedDocumentId,
          documentName: data.documentName,
          matterId: data.matterId,
          clientId: data.clientId,
          recipientName: data.recipientName,
          recipientEmail: data.recipientEmail,
          message: data.message,
        });
      } else if (data.documentId) {
        await sendForSignature({
          documentId: data.documentId,
          documentName: data.documentName,
          matterId: data.matterId,
          clientId: data.clientId,
          recipientName: data.recipientName,
          recipientEmail: data.recipientEmail,
          message: data.message,
        });
      } else {
        throw new Error("No document selected");
      }
      toast({ title: "Sent for signature", description: `${data.recipientName} will receive an email.` });
      setSendDialogOpen(false);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to send. Check recipient details.";
      toast({ title: "Error", description: message, variant: "destructive" });
      throw err;
    }
  };

  const handleReminder = async (id: Id<"signatureRequests">) => {
    try {
      await sendReminder({ id });
      toast({ title: "Reminder sent" });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to send reminder";
      toast({ title: "Error", description: message, variant: "destructive" });
    }
  };

  const handleCancel = async (id: Id<"signatureRequests">) => {
    try {
      await cancelRequest({ id });
      toast({ title: "Request cancelled" });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to cancel request";
      toast({ title: "Error", description: message, variant: "destructive" });
    }
  };

  const handleVerify = async (id: Id<"signatureRequests">) => {
    setVerifyingId(id);
    try {
      const result = await verifyIntegrityAction({ requestId: id });
      if (result.match) {
        toast({
          title: "Integrity verified",
          description:
            "The document matches the SHA-256 hash recorded when it was signed. It has not been altered.",
          variant: "default" as const,
        });
      } else {
        toast({
          title: "Integrity check FAILED",
          description:
            "The document content no longer matches the hash recorded at signing time.",
          variant: "destructive",
        });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to verify integrity";
      toast({ title: "Error", description: message, variant: "destructive" });
    } finally {
      setVerifyingId(null);
    }
  };

  const isLoading = requests === undefined;
  const hasRequests = (requests?.length ?? 0) > 0;

  return (
    <LegalPageShell
      className="legal-emerald"
      title="E-Signatures"
      description="Send documents for electronic signature"
      icon={FileSignature}
      headerActions={
        <Button onClick={() => setSendDialogOpen(true)} className="legal-btn-primary border-0">
          <Pen className="h-4 w-4 mr-2" />
          Send for Signature
        </Button>
      }
    >
      <MotionConfig reducedMotion="user">
        <motion.div variants={containerVariants} initial="hidden" animate="show">
          {stats && (
            <motion.div variants={itemVariants} className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: "Pending", value: stats.pending, tone: "crm-stat--dusk" },
                { label: "Signed", value: stats.signed, tone: "crm-stat--conversion" },
                { label: "Declined", value: stats.declined, tone: "crm-stat--attention" },
                { label: "Total", value: stats.total, tone: "crm-stat--neutral" },
              ].map((s) => (
                <Card key={s.label} className={`crm-stat ${s.tone}`}>
                  <CardContent className="p-2 text-center py-5">
                    <div className="crm-stat-value text-2xl">{s.value}</div>
                    <div className="crm-stat-label text-muted-foreground mt-1.5">{s.label}</div>
                  </CardContent>
                </Card>
              ))}
            </motion.div>
          )}

          <motion.div variants={itemVariants} className="flex gap-2 flex-wrap pt-1">
            {STATUS_FILTERS.map((f) => (
              <Button
                key={f}
                variant={filter === f ? "default" : "outline"}
                size="sm"
                onClick={() => setFilter(f)}
                className={filter === f ? "legal-btn-primary border-0" : ""}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </Button>
            ))}
          </motion.div>

          <motion.div variants={itemVariants} className="space-y-2">
        {isLoading && (
          <Card>
            <CardContent className="p-8 text-center text-muted-foreground">
              Loading signature requests...
            </CardContent>
          </Card>
        )}

        {!isLoading && !hasRequests && (
          <Card>
            <CardContent className="p-8 text-center text-muted-foreground">
              <FileSignature className="h-8 w-8 mx-auto mb-3 opacity-50" />
              <p>No signature requests yet</p>
              <Button variant="outline" className="mt-4" onClick={() => setSendDialogOpen(true)}>
                Send your first document
              </Button>
            </CardContent>
          </Card>
        )}

          {requests?.map((req) => {
            const config = statusConfig[req.status] || statusConfig.pending;
            const Icon = config.icon;
            const expanded = expandedId === req._id;
            return (
              <Card key={req._id} className="hover:shadow-sm transition-shadow">
                <CardContent className="p-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="h-9 w-9 rounded-lg bg-muted flex items-center justify-center shrink-0">
                      <Icon className={`h-4 w-4 ${config.color.split(" ")[0]}`} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{req.documentName}</p>
                      <p className="text-xs text-muted-foreground">
                        To: {req.recipientName} &middot; {req.recipientEmail}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Sent {format(req.sentAt, "MMM d, yyyy")}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`text-xs px-2 py-1 rounded-full ${config.color}`}>
                      {config.label}
                    </span>
                    {(req.lastIntegrityResult === "match" || req.lastIntegrityResult === "mismatch") && (
                      req.lastIntegrityResult === "match" ? (
                        <span
                          title={`Integrity verified ${req.lastVerifiedAt ? format(req.lastVerifiedAt, "MMM d, yyyy") : ""}`}
                          className="flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Verified
                        </span>
                      ) : (
                        <span
                          title={`Integrity mismatch detected ${req.lastVerifiedAt ? format(req.lastVerifiedAt, "MMM d, yyyy") : ""}`}
                          className="flex items-center gap-1 text-[11px] font-semibold text-red-600 dark:text-red-400"
                        >
                          <ShieldAlert className="h-3.5 w-3.5" />
                          Mismatch
                        </span>
                      )
                    )}
                    {req.status === "sent" && (
                      <>
                        <Button variant="ghost" size="icon" onClick={() => handleReminder(req._id)} title="Send reminder">
                          <RefreshCw className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleCancel(req._id)} title="Cancel">
                          <XCircle className="h-3.5 w-3.5" />
                        </Button>
                      </>
                    )}
                    {req.status === "signed" && (
                      <>
                        <span className="text-xs text-muted-foreground">
                          {req.signedAt && format(req.signedAt, "MMM d, yyyy")}
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 gap-1.5"
                          disabled={verifyingId === req._id}
                          onClick={() => handleVerify(req._id)}
                          title="Re-hash the document and compare against the seal recorded at signing"
                        >
                          <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                          {verifyingId === req._id ? "Verifying…" : "Verify"}
                        </Button>
                      </>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-expanded={expanded}
                      aria-label="Toggle audit trail"
                      onClick={() => setExpandedId(expanded ? null : req._id)}
                    >
                      <ScrollText className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardContent>

                {expanded && (
                  <CardContent className="px-4 pb-4 pt-0">
                    <div className="rounded-lg border border-border bg-muted/40 p-4">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Audit trail
                        </h4>
                        {req.documentHash && (
                          <span
                            className="font-mono text-[10px] text-muted-foreground truncate max-w-[240px]"
                            title={`Sealed SHA-256: ${req.documentHash}`}
                          >
                            SHA-256 {req.documentHash.slice(0, 16)}…
                          </span>
                        )}
                      </div>
                      <ol className="relative space-y-3 before:absolute before:left-[5px] before:top-2 before:bottom-2 before:w-px before:bg-border">
                        {(req.auditTrail || []).length === 0 && (
                          <li className="text-sm text-muted-foreground pl-6">No events recorded</li>
                        )}
                        {(req.auditTrail || []).slice().reverse().map((entry, idx) => {
                          const isMismatch = entry.event === "integrity_verified" && entry.details?.includes("MISMATCH");
                          return (
                            <li key={`${entry.event}-${entry.timestamp}-${idx}`} className="relative pl-6">
                              <span
                                aria-hidden
                                className={`absolute left-0 top-1.5 h-[11px] w-[11px] rounded-full border-2 ${
                                  isMismatch
                                    ? "border-red-500 bg-red-500/30"
                                    : idx === (req.auditTrail?.length ?? 0) - 1
                                      ? "border-[var(--color-accent)] bg-[var(--color-accent)]/40"
                                      : "border-border bg-background"
                                }`}
                              />
                              <div className="flex flex-wrap items-baseline gap-x-2">
                                <span className="text-sm font-medium">
                                  {AUDIT_EVENT_LABELS[entry.event] ?? entry.event}
                                </span>
                                <span className="text-xs tabular-nums text-muted-foreground">
                                  {format(entry.timestamp, "MMM d, yyyy HH:mm:ss")}
                                </span>
                              </div>
                              {entry.details && (
                                <p
                                  className={`mt-0.5 break-all font-mono text-[11px] ${
                                    isMismatch ? "text-red-600 dark:text-red-400" : "text-muted-foreground"
                                  }`}
                                >
                                  {entry.details}
                                </p>
                              )}
                              {entry.ipAddress && (
                                <p className="text-[11px] text-muted-foreground">IP {entry.ipAddress}</p>
                              )}
                            </li>
                          );
                        })}
                      </ol>
                    </div>
                  </CardContent>
                )}
              </Card>
            );
          })}
          </motion.div>
        </motion.div>
      </MotionConfig>

      <SendForSignatureDialog
        isOpen={sendDialogOpen}
        onClose={() => setSendDialogOpen(false)}
        documents={(documents || []).filter((d) => !d.isFolder)}
        generatedDocuments={generatedDocuments || []}
        matters={matters || []}
        clients={clients || []}
        onSubmit={handleSend}
      />
    </LegalPageShell>
  );
};

export default SigningPage;
