import { useEffect, useState } from "react";
import { useAuth, useUser, SignInButton } from "@clerk/clerk-react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import LoadingSpinner from "@/components/LoadingSpinner";
import { CheckCircle2, XCircle, Clock, ArrowRight, LogIn } from "lucide-react";

const InviteAcceptPage = () => {
  const { token } = useParams<{ token: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isLoaded, isSignedIn } = useAuth();
  const { user } = useUser();

  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const inviteInfo = useQuery(api.team.getInviteByToken, token ? { token } : "skip");

  const acceptInvitation = useMutation(api.team.acceptInvitation);

  useEffect(() => {
    if (inviteInfo && inviteInfo.status === "accepted") {
      setSuccess(true);
    }
  }, [inviteInfo]);

  const handleAccept = async () => {
    if (!token) return;
    setActionLoading(true);
    setError(null);
    try {
      await acceptInvitation({ token });
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to accept invitation");
    } finally {
      setActionLoading(false);
    }
  };

  if (!isLoaded) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (inviteInfo === undefined) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!inviteInfo) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[var(--color-bg)]">
        <Card className="max-w-md w-full">
          <CardHeader className="text-center">
            <XCircle className="h-12 w-12 mx-auto text-destructive mb-4" />
            <CardTitle>Invalid Invitation</CardTitle>
            <CardDescription>
              This invitation link is invalid or has been removed.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center">
            <Button onClick={() => navigate("/")} variant="outline">
              Go to Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (success) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[var(--color-bg)]">
        <Card className="max-w-md w-full">
          <CardHeader className="text-center">
            <CheckCircle2 className="h-12 w-12 mx-auto text-green-500 mb-4" />
            <CardTitle>Welcome to the Team!</CardTitle>
            <CardDescription>
              You have successfully joined the firm. You can now access the dashboard.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center gap-2">
            <Button onClick={() => navigate("/dashboard")}>
              Go to Dashboard <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (inviteInfo.expired || inviteInfo.status === "cancelled") {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[var(--color-bg)]">
        <Card className="max-w-md w-full">
          <CardHeader className="text-center">
            <Clock className="h-12 w-12 mx-auto text-yellow-500 mb-4" />
            <CardTitle>Invitation Expired</CardTitle>
            <CardDescription>
              This invitation has expired. Please contact the person who invited you to send a new one.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center">
            <Button onClick={() => navigate("/")} variant="outline">
              Go to Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[var(--color-bg)]">
        <Card className="max-w-md w-full">
          <CardHeader className="text-center">
            <LogIn className="h-12 w-12 mx-auto mb-4" style={{ color: "var(--color-accent)" }} />
            <CardTitle>Sign In to Accept Invitation</CardTitle>
            <CardDescription>
              You have been invited to join a firm as <strong>{inviteInfo.email}</strong> with the role of <strong>{inviteInfo.role}</strong>.
              Please sign in or create an account to accept.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center">
            <SignInButton mode="modal" forceRedirectUrl={window.location.href}>
              <Button>
                Sign In <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </SignInButton>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-[var(--color-bg)]">
      <Card className="max-w-md w-full">
        <CardHeader className="text-center">
          <CheckCircle2 className="h-12 w-12 mx-auto mb-4" style={{ color: "var(--color-accent)" }} />
          <CardTitle>Accept Invitation</CardTitle>
          <CardDescription>
            You have been invited to join the firm as <strong>{inviteInfo.email}</strong> with the role of <strong>{inviteInfo.role}</strong>.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {error && (
            <div className="p-2 rounded-md bg-destructive/10 text-destructive text-sm">
              {error}
            </div>
          )}
          <div className="flex gap-2 justify-center">
            <Button variant="outline" onClick={() => navigate("/")}>
              Cancel
            </Button>
            <Button onClick={handleAccept} disabled={actionLoading}>
              {actionLoading ? (
                <LoadingSpinner size="sm" />
              ) : (
                <>
                  Accept Invitation <ArrowRight className="h-4 w-4 ml-2" />
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default InviteAcceptPage;
