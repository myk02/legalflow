/**
 * Integrations — Gmail (Clerk) + client email workspace with AI drafts.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { useUser } from "@clerk/clerk-react";
import { useAction, useMutation, useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Mail, CheckCircle2, Info, Loader2, X, ChevronDown, Link2, Shield, Settings } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { SettingsSectionLayout } from "./SettingsSectionLayout";
import { ClientEmailWorkspace } from "./ClientEmailWorkspace";

const GMAIL_SEND_SCOPE = "https://www.googleapis.com/auth/gmail.send";
const PENDING_CONNECT_FLAG = "gmail:pendingConnect";

function getGoogleExternalAccount(user: ReturnType<typeof useUser>["user"]) {
  if (!user?.externalAccounts?.length) return undefined;
  return user.externalAccounts.find((acc) => {
    const provider = String(acc.provider ?? "");
    return provider === "google" || provider === "oauth_google";
  });
}

export const IntegrationsSection = () => {
  const { user } = useUser();
  const { toast } = useToast();
  const gmailStatus = useQuery(api.settings.getGmailStatus);
  const clients = useQuery(api.clients.listWithMattersForEmail);
  const disconnectGmail = useMutation(api.settings.disconnectGmail);
  const connectGmailViaClerk = useAction(api.actions.clerkGmail.connectGmailViaClerk);

  const [isConnecting, setIsConnecting] = useState(false);
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  const [isReauthorizing, setIsReauthorizing] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [configError, setConfigError] = useState(false);
  const autoConnectRan = useRef(false);

  const googleAccount = useMemo(() => getGoogleExternalAccount(user), [user]);
  const hasGoogleLinked = Boolean(googleAccount);
  const googleEmail = googleAccount?.emailAddress ?? user?.primaryEmailAddress?.emailAddress ?? null;

  const gmailLoading = gmailStatus === undefined;
  const gmailConnected = gmailStatus?.connected ?? false;
  const gmailUser = gmailStatus?.gmailUser ?? null;

  const handleConnectClerk = async () => {
    setIsConnecting(true);
    setConfigError(false);
    try {
      const result = await connectGmailViaClerk();
      if (result.success) { toast({ title: "Gmail connected", description: result.message }); return; }
      if (result.needsReauth) { toast({ title: "Permission required", description: result.message, variant: "destructive" }); return; }
      if (result.needsGoogleAccount) { toast({ title: "Link Google account", description: result.message, variant: "destructive" }); }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Please try again.";
      // Server-side Google credential mismatch — retrying cannot succeed.
      if (message.includes("GOOGLE_CREDENTIALS_INVALID")) {
        setConfigError(true);
      } else {
        toast({ title: "Could not connect Gmail", description: message, variant: "destructive" });
      }
    } finally { setIsConnecting(false); }
  };

  const handleLinkGoogleAccount = async () => {
    if (!user) return;
    setIsReauthorizing(true);
    try {
      // After the Google round-trip we land back on this page; auto-connect.
      sessionStorage.setItem(PENDING_CONNECT_FLAG, "1");
      if (googleAccount) {
        await googleAccount.reauthorize({ redirectUrl: `${window.location.origin}/settings/integrations`, additionalScopes: [GMAIL_SEND_SCOPE] });
      } else {
        await user.createExternalAccount({ strategy: "oauth_google", redirectUrl: `${window.location.origin}/settings/integrations`, additionalScopes: [GMAIL_SEND_SCOPE] });
      }
    } catch (error) {
      sessionStorage.removeItem(PENDING_CONNECT_FLAG);
      toast({ title: "Could not open Google", description: error instanceof Error ? error.message : "Please try again.", variant: "destructive" });
      setIsReauthorizing(false);
    }
  };

  // Returning from the Google consent screen: finish connecting automatically.
  useEffect(() => {
    if (autoConnectRan.current || gmailLoading || gmailConnected || !hasGoogleLinked) return;
    if (sessionStorage.getItem(PENDING_CONNECT_FLAG) !== "1") return;
    autoConnectRan.current = true;
    sessionStorage.removeItem(PENDING_CONNECT_FLAG);
    void handleConnectClerk();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gmailLoading, gmailConnected, hasGoogleLinked]);

  const handleDisconnect = async () => {
    setIsDisconnecting(true);
    try { await disconnectGmail(); toast({ title: "Gmail disconnected" }); }
    catch { toast({ title: "Could not disconnect", description: "Please try again.", variant: "destructive" }); }
    finally { setIsDisconnecting(false); }
  };

  return (
    <SettingsSectionLayout
      title="Integrations"
      description="Connect Gmail and send personalized client emails using data already in LegalFlow."
    >
      <div className="legal-panel legal-panel--static overflow-hidden">
        <div className="legal-panel-header">
          <div className="flex items-center gap-3">
            <div className="icon-box"><Mail className="h-5 w-5" /></div>
            <div>
              <h3 className="text-sm font-semibold" style={{ color: "var(--color-text-primary)" }}>Gmail</h3>
              <p className="text-xs mt-0.5" style={{ color: "var(--color-text-secondary)" }}>Send client emails from your Google account.</p>
            </div>
          </div>
          {gmailLoading ? (
            <Badge variant="outline" className="gap-1"><Loader2 className="h-3 w-3 animate-spin" />Checking…</Badge>
          ) : (
            <Badge variant={gmailConnected ? "default" : "outline"}>
              {gmailConnected ? <><CheckCircle2 className="h-3 w-3 mr-1" />Connected</> : "Not connected"}
            </Badge>
          )}
        </div>
        <div className="legal-panel-body pt-0">
          <table className="w-full">
            <tbody>
              <tr className="border-b border-[var(--color-border)] last:border-b-0">
                <td className="py-3 px-4">
                  {gmailLoading ? (
                    <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>Checking Gmail connection…</p>
                  ) : gmailConnected ? (
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium" style={{ color: "var(--color-text-primary)" }}>Sending as</p>
                        <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{gmailUser}</p>
                        {gmailStatus?.viaClerk && (
                          <p className="text-xs mt-1 flex items-center gap-1" style={{ color: "var(--color-text-secondary)" }}>
                            <Shield className="h-3 w-3" />Linked via your Clerk Google sign-in
                          </p>
                        )}
                      </div>
                      <Button variant="outline" size="sm" onClick={handleDisconnect} disabled={isDisconnecting}>
                        {isDisconnecting ? <Loader2 className="h-4 w-4 animate-spin" /> : <><X className="h-4 w-4 mr-2" />Disconnect</>}
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {configError && (
                        <Alert variant="destructive">
                          <Settings className="h-4 w-4" />
                          <AlertTitle>Server-side setup needed</AlertTitle>
                          <AlertDescription>
                            <div className="space-y-1.5 text-xs">
                              <p>
                                Google rejected this app's OAuth credentials
                                (<code>invalid_client</code>). Retrying won't help until the
                                Google client secret in the Clerk dashboard matches Google Cloud
                                Console:
                              </p>
                              <ol className="list-decimal pl-4 space-y-0.5">
                                <li>
                                  Google Cloud Console ? APIs &amp; Services ? Credentials ? copy
                                  your OAuth client's secret (or reset it)
                                </li>
                                <li>
                                  Clerk Dashboard ? Configure ? SSO Connections ? Google ? paste
                                  the matching Client ID + secret ? Save
                                </li>
                                <li>Re-link Google above, then Connect Gmail</li>
                              </ol>
                              <p className="text-muted-foreground">
                                Until then, you can still send email via the app-password option
                                below.
                              </p>
                            </div>
                          </AlertDescription>
                        </Alert>
                      )}
                      <Alert>
                        <Info className="h-4 w-4" />
                        <AlertTitle>Use your sign-in Google account</AlertTitle>
                        <AlertDescription>We use Clerk to access Google on your behalf. Allow sending email once, then use the client email tools below.</AlertDescription>
                      </Alert>
                      {hasGoogleLinked ? (
                        <div className="rounded-lg border p-3 space-y-3">
                          <p className="text-sm font-medium flex items-center gap-3" style={{ color: "var(--color-text-primary)" }}>
                            <Link2 className="h-4 w-4" style={{ color: "var(--color-text-secondary)" }} />Google account on your profile
                          </p>
                          <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{googleEmail}</p>
                          <Button onClick={handleConnectClerk} disabled={isConnecting || isReauthorizing}>
                            {isConnecting ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Connecting…</> : "Connect Gmail"}
                          </Button>
                        </div>
                      ) : (
                        <div className="rounded-lg border border-dashed p-3 space-y-3">
                          <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>Link Google (with permission to send email), then connect Gmail.</p>
                          <Button onClick={handleLinkGoogleAccount} disabled={isReauthorizing || isConnecting}>
                            {isReauthorizing ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Opening Google…</> : "Link Google account"}
                          </Button>
                        </div>
                      )}
                      {hasGoogleLinked && (
                        <Button type="button" variant="link" className="h-auto p-0 text-xs" onClick={handleLinkGoogleAccount} disabled={isReauthorizing}>
                          Grant or refresh Gmail send permission
                        </Button>
                      )}
                    </div>
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <ClientEmailWorkspace gmailConnected={gmailConnected} gmailUser={gmailUser} />

      <Collapsible open={advancedOpen} onOpenChange={setAdvancedOpen}>
        <CollapsibleTrigger asChild>
          <Button variant="ghost" size="sm" className="gap-3 px-0">
            <ChevronDown className={`h-4 w-4 transition-transform ${advancedOpen ? "rotate-180" : ""}`} />
            Alternative: App password (advanced)
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="pt-2">
          <AppPasswordFallback />
        </CollapsibleContent>
      </Collapsible>

      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription className="text-xs">
          <strong>AI emails:</strong> Set <code className="text-[11px] bg-[var(--color-bg)] px-1 rounded">OPENROUTER_API_KEY</code>{" "}
          in Convex environment variables (server-side). Model: Nemotron 3 Nano Omni (free).
        </AlertDescription>
      </Alert>
    </SettingsSectionLayout>
  );
};

function AppPasswordFallback() {
  const { toast } = useToast();
  const connectGmail = useMutation(api.settings.connectGmail);
  const testGmailConnection = useAction(api.actions.gmailConnection.testGmailConnection);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const handleConnect = async () => {
    const gmailUser = email.trim();
    const gmailAppPassword = password.replace(/\s/g, "");
    if (!gmailUser || !gmailAppPassword) return;
    setBusy(true);
    try {
      const test = await testGmailConnection({ gmailUser, gmailAppPassword });
      if (!test.success) { toast({ title: "Connection failed", description: test.message, variant: "destructive" }); return; }
      await connectGmail({ gmailUser, gmailAppPassword });
      toast({ title: "Connected via app password" });
      setEmail(""); setPassword("");
    } catch (error) {
      toast({ title: "Failed", description: error instanceof Error ? error.message : "Try again", variant: "destructive" });
    } finally { setBusy(false); }
  };

  return (
    <div className="legal-panel legal-panel--static overflow-hidden">
      <div className="legal-panel-body">
        <p className="text-xs mb-3" style={{ color: "var(--color-text-secondary)" }}>Use a Google App Password only if Clerk Google connection is not available.</p>
        <div className="space-y-3">
          <input type="email" placeholder="Gmail address" value={email} onChange={(e) => setEmail(e.target.value)} className="flex h-10 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm" />
          <input type="password" placeholder="16-character app password" value={password} onChange={(e) => setPassword(e.target.value)} className="flex h-10 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm" />
          <Button type="button" size="sm" onClick={handleConnect} disabled={busy}>
            {busy && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Connect with app password
          </Button>
        </div>
      </div>
    </div>
  );
};
