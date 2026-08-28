import { useEffect, useMemo, useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/components/ui/use-toast";
import { SignaturePad } from "@/features/signing/components/SignaturePad";
import LoadingSpinner from "@/components/LoadingSpinner";
import {
  CheckCircle2,
  XCircle,
  FileSignature,
  FileText,
  Download,
  X as XIcon,
  ShieldCheck,
  Clock,
} from "lucide-react";

const CONSENT_DISCLOSURE =
  "ESIGN electronic-record disclosure accepted by signer prior to signing";

const fetchClientIp = async (): Promise<string | undefined> => {
  if (typeof window === "undefined") return undefined;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2500);
    const res = await fetch("https://api.ipify.org?format=json", { signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) return undefined;
    const data = (await res.json()) as { ip?: string };
    return data.ip;
  } catch {
    return undefined;
  }
};

const SignPage = () => {
  const { token } = useParams<{ token: string }>();
  const [signatureData, setSignatureData] = useState<string | null>(null);
  const [typedEmail, setTypedEmail] = useState("");
  const [consentGiven, setConsentGiven] = useState(false);
  const [showDeclineDialog, setShowDeclineDialog] = useState(false);
  const [declineReason, setDeclineReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState<null | "signed" | "declined">(null);
  const { toast } = useToast();

  const request = useQuery(
    api.esignatures.getByToken,
    token ? { token } : "skip",
  );
  const documentInfo = useQuery(
    api.esignatures.getDocumentForSigning,
    token ? { token } : "skip",
  );
  const recordView = useMutation(api.esignatures.view);
  const signMutation = useMutation(api.esignatures.sign);
  const declineMutation = useMutation(api.esignatures.decline);

  // The signer must prove the email the request was sent to — an echoed
  // address would make server-side verification meaningless.
  const emailMatches = useMemo(
    () =>
      Boolean(request?.recipientEmail) &&
      typedEmail.trim().toLowerCase() === request!.recipientEmail.toLowerCase(),
    [typedEmail, request]
  );

  useEffect(() => {
    if (!request || !token) return;
    if (request.status === "signed" || request.status === "declined" || request.isExpired) return;
    if (request.status !== "sent" && request.status !== "viewed") return;
    if (request.status === "viewed") return;
    const userAgent = typeof navigator !== "undefined" ? navigator.userAgent : undefined;
    void fetchClientIp().then((ipAddress) => {
      void recordView({ token, ipAddress, userAgent }).catch(() => undefined);
    });
  }, [request, token, recordView]);

  const handleSign = async () => {
    if (!token || !signatureData || !request?.recipientEmail) return;
    if (!consentGiven) return;
    if (!emailMatches) return;
    setSubmitting(true);
    try {
      const userAgent = typeof navigator !== "undefined" ? navigator.userAgent : undefined;
      const ipAddress = await fetchClientIp();
      await signMutation({
        token,
        signatureData,
        signerEmail: typedEmail.trim(),
        ipAddress,
        userAgent,
        consentDisclosure: CONSENT_DISCLOSURE,
      });
      setCompleted("signed");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to submit signature";
      toast({ title: "Error", description: message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDecline = async () => {
    if (!token) return;
    setSubmitting(true);
    try {
      await declineMutation({ token, reason: declineReason || undefined });
      setCompleted("declined");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to decline";
      toast({ title: "Error", description: message, variant: "destructive" });
    } finally {
      setSubmitting(false);
      setShowDeclineDialog(false);
    }
  };

  if (!token) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Card className="max-w-md w-full">
          <CardHeader>
            <XCircle className="h-12 w-12 text-destructive mb-4" />
            <CardTitle>Invalid Link</CardTitle>
            <CardDescription>The signing link is missing a token.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (request === undefined) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <LoadingSpinner size="lg" text="Loading signature request..." />
      </div>
    );
  }

  if (request === null) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Card className="max-w-md w-full">
          <CardHeader>
            <XCircle className="h-12 w-12 text-destructive mb-4" />
            <CardTitle>Invalid or Expired Link</CardTitle>
            <CardDescription>
              This signature request could not be found. Please check the link or contact the sender.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (completed === "signed" || request.status === "signed") {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CheckCircle2 className="h-12 w-12 text-emerald-500 mb-4" />
            <CardTitle>Signature Submitted</CardTitle>
            <CardDescription>
              Thank you. The sender has been notified and a copy of the signed document will be sent to you.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (completed === "declined" || request.status === "declined") {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Card className="max-w-md w-full">
          <CardHeader>
            <XCircle className="h-12 w-12 text-muted-foreground mb-4" />
            <CardTitle>Signature Declined</CardTitle>
            <CardDescription>
              You have declined to sign this document. The sender has been notified.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (request.isExpired || request.status === "expired") {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Card className="max-w-md w-full">
          <CardHeader>
            <XCircle className="h-12 w-12 text-muted-foreground mb-4" />
            <CardTitle>Link Expired</CardTitle>
            <CardDescription>
              This signature request has expired. Please contact the sender to request a new link.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-4 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="text-center">
          <FileSignature className="h-10 w-10 mx-auto mb-3 text-accent" />
          <h1 className="text-2xl font-bold">Document Signature Request</h1>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>{request.documentName}</CardTitle>
            <CardDescription>
              {request.recipientName} ({request.recipientEmail})
            </CardDescription>
          </CardHeader>
          {(request.senderName || request.senderFirm || request.expiresAt) && (
            <CardContent className="pb-0">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
                {(request.senderFirm || request.senderName) && (
                  <span className="flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                    Sent by{request.senderName ? ` ${request.senderName}` : ""}
                    {request.senderFirm ? ` · ${request.senderFirm}` : ""}
                  </span>
                )}
                {request.expiresAt && (
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" />
                    Link expires {new Date(request.expiresAt).toLocaleDateString(undefined, {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                )}
              </div>
            </CardContent>
          )}
          {request.message && (
            <CardContent>
              <div className="bg-muted rounded-lg p-3 text-sm whitespace-pre-wrap">
                {request.message}
              </div>
            </CardContent>
          )}
        </Card>

        {documentInfo && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <FileText className="h-4 w-4" /> Document
              </CardTitle>
              <CardDescription>
                Review the full document before you sign.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {documentInfo.fileType.includes("pdf") && documentInfo.storageUrl ? (
                <iframe
                  src={documentInfo.storageUrl}
                  title={documentInfo.fileName}
                  className="w-full h-96 rounded-lg border"
                />
              ) : documentInfo.fileType.includes("image") && documentInfo.storageUrl ? (
                <img
                  src={documentInfo.storageUrl}
                  alt={documentInfo.fileName}
                  className="max-h-96 rounded-lg border mx-auto"
                />
              ) : documentInfo.generatedContent ? (
                <iframe
                  title={documentInfo.fileName}
                  srcDoc={documentInfo.generatedContent}
                  sandbox=""
                  className="w-full h-96 rounded-lg border bg-white"
                />
              ) : null}
              <div className="flex justify-end">
                {documentInfo.storageUrl ? (
                  <Button variant="outline" size="sm" asChild>
                    <a href={documentInfo.storageUrl} download={documentInfo.fileName}>
                      <Download className="h-4 w-4 mr-2" /> Download a copy
                    </a>
                  </Button>
                ) : null}
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Verify your identity</CardTitle>
            <CardDescription>
              Confirm the email address this request was sent to.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Input
              type="email"
              value={typedEmail}
              onChange={(e) => setTypedEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              aria-label="Confirm your email address"
            />
            {typedEmail && !emailMatches && (
              <p className="text-xs text-destructive mt-2">
                That doesn&apos;t match the email this request was sent to.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Sign Document</CardTitle>
            <CardDescription>
              Draw or type your signature below, accept the electronic-signature consent, then click "Submit Signature".
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <SignaturePad onSave={setSignatureData} onClear={() => setSignatureData(null)} />

            <div
              className={`rounded-lg border p-3 ${
                consentGiven ? "border-emerald-500/30 bg-emerald-500/5" : "border-border bg-muted/40"
              }`}
            >
              <label className="flex items-start gap-3 cursor-pointer">
                <Checkbox
                  checked={consentGiven}
                  onCheckedChange={(checked) => setConsentGiven(checked === true)}
                  className="mt-0.5"
                  id="esign-consent"
                />
                <span className="text-sm leading-relaxed">
                  <label htmlFor="esign-consent" className="font-medium cursor-pointer">
                    I agree to use electronic records and signatures.
                  </label>
                  <span className="block mt-1 text-xs text-muted-foreground">
                    By checking this box and signing below, I confirm that I am able to access and read
                    electronic documents, and I agree to conduct this transaction electronically. My
                    electronic signature will be as legally binding as a handwritten signature under the
                    U.S. ESIGN Act and UETA. This agreement, along with my name, email address, IP address,
                    and the date and time of signing, will be recorded in an audit trail as evidence of my
                    signature.
                  </span>
                </span>
              </label>
            </div>

            {!consentGiven && signatureData && (
              <p className="text-xs text-amber-600 dark:text-amber-400">
                Accept the electronic-record disclosure above to enable submission.
              </p>
            )}
            {signatureData && consentGiven && !emailMatches && (
              <p className="text-xs text-amber-600 dark:text-amber-400">
                Confirm your email address above to enable submission.
              </p>
            )}

            <div className="flex flex-wrap gap-3">
              <Button
                onClick={handleSign}
                disabled={!signatureData || !consentGiven || !emailMatches || submitting}
                className="flex-1 sm:flex-none"
              >
                {submitting ? "Submitting..." : "Submit Signature"}
              </Button>
              <Button
                variant="outline"
                onClick={() => setShowDeclineDialog(true)}
                disabled={submitting}
              >
                <XIcon className="h-4 w-4 mr-1" /> Decline
              </Button>
            </div>
          </CardContent>
        </Card>

        {showDeclineDialog && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Decline signature"
            className="fixed inset-0 bg-black/50 flex items-center justify-center p-3 z-50"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowDeclineDialog(false);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") setShowDeclineDialog(false);
            }}
          >
            <Card className="max-w-md w-full" tabIndex={-1} autoFocus>
              <CardHeader>
                <CardTitle>Decline Signature</CardTitle>
                <CardDescription>Let the sender know why (optional).</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Textarea
                  value={declineReason}
                  onChange={(e) => setDeclineReason(e.target.value)}
                  rows={4}
                  placeholder="Reason for declining..."
                />
                <div className="flex justify-end gap-3">
                  <Button variant="outline" onClick={() => setShowDeclineDialog(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleDecline} disabled={submitting}>
                    Confirm Decline
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};

export default SignPage;
