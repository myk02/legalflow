/**
 * Google OAuth Callback Handler
 * Handles the redirect from Google OAuth flow
 */

import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAction } from "convex/react";
import { api } from "@convex/_generated/api";
import LoadingSpinner from "@/components/LoadingSpinner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

const GoogleOAuthCallback = () => {
  const navigate = useNavigate();
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("");
  const exchangeCodeForTokens = useAction(api.actions.gmailOAuth.exchangeCodeForTokens);
  const handledRef = useRef(false);

  useEffect(() => {
    if (handledRef.current) return;
    handledRef.current = true;

    const handleCallback = async () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const code = params.get("code");
        const state = params.get("state");
        const error = params.get("error");

        if (error) {
          throw new Error(`Google OAuth error: ${error}`);
        }

        const savedState = sessionStorage.getItem("oauth_state");
        if (!state || state !== savedState) {
          throw new Error("Invalid state parameter. Please try connecting again.");
        }

        const provider = sessionStorage.getItem("oauth_provider");
        if (provider !== "google_gmail") {
          throw new Error("Invalid OAuth provider");
        }

        if (!code) {
          throw new Error("No authorization code received from Google");
        }

        const result = await exchangeCodeForTokens({
          code,
          redirectUri: `${window.location.origin}/auth/google/callback`,
        });

        sessionStorage.removeItem("oauth_state");
        sessionStorage.removeItem("oauth_provider");

        setStatus("success");
        setMessage(
          `Gmail authorized${result.email ? ` for ${result.email}` : ""}. Use an app password in Settings to send email.`
        );

        setTimeout(() => {
          navigate("/settings/integrations");
        }, 2500);
      } catch (err: unknown) {
        console.error("OAuth callback error:", err);
        setStatus("error");
        setMessage(err instanceof Error ? err.message : "Failed to connect Gmail. Please try again.");
        sessionStorage.removeItem("oauth_state");
        sessionStorage.removeItem("oauth_provider");
      }
    };

    void handleCallback();
  }, [exchangeCodeForTokens, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-2">
      <div className="max-w-md w-full">
        {status === "loading" && (
          <div className="rounded-lg border bg-card p-8 text-center shadow-sm">
            <LoadingSpinner size="lg" className="mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Connecting Gmail…</h2>
            <p className="text-sm text-muted-foreground">Completing sign-in with Google</p>
          </div>
        )}

        {status === "success" && (
          <div className="rounded-lg border bg-card p-8">
            <div className="flex flex-col items-center text-center">
              <div className="h-16 w-16 rounded-full bg-emerald-500/10 flex items-center justify-center mb-4">
                <CheckCircle2 className="h-8 w-8 text-emerald-600" />
              </div>
              <h2 className="text-xl font-semibold mb-2">Authorized</h2>
              <p className="text-sm text-muted-foreground mb-4">{message}</p>
              <LoadingSpinner size="sm" />
            </div>
          </div>
        )}

        {status === "error" && (
          <div className="rounded-lg border bg-card p-8">
            <div className="flex flex-col items-center text-center">
              <div className="h-16 w-16 rounded-full bg-destructive/10 flex items-center justify-center mb-4">
                <XCircle className="h-8 w-8 text-destructive" />
              </div>
              <h2 className="text-xl font-semibold mb-2">Connection failed</h2>
              <Alert variant="destructive" className="mb-4 text-left">
                <AlertDescription className="text-sm">{message}</AlertDescription>
              </Alert>
              <Button onClick={() => navigate("/settings/integrations")} className="w-full">
                Back to integrations
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default GoogleOAuthCallback;
