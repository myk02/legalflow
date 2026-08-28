import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { useAuth, useUser } from "@clerk/clerk-react";
import { useNavigate } from "react-router-dom";
import { useEffect, useRef } from "react";
import { toast } from "@/components/ui/sonner";
import LoadingSpinner from "./LoadingSpinner";
import { usePersistentTrialTimer } from "@/hooks/usePersistentTrialTimer";

interface TrialGuardProps {
  children: React.ReactNode;
}

export const TrialGuard = ({ children }: TrialGuardProps) => {
  const { userId, isLoaded: authLoaded } = useAuth();
  const { user, isLoaded: userLoaded } = useUser();
  const isReady = authLoaded && userLoaded;
  const navigate = useNavigate();
  const initializeTrial = useMutation(api.trial.initializeTrial);
  const initRef = useRef(false);
  const { setTrialEndDate } = usePersistentTrialTimer();

  const trialStatus = useQuery(
    api.trial.getTrialStatus,
    userId ? { clerkId: userId } : "skip"
  );

  // Portal clients must never be provisioned as staff — their access is
  // resolved through the clients table instead of a users record.
  const sessionInfo = useQuery(api.session.getSessionInfo);
  const isPortalClient = sessionInfo?.portalAccess === true;

  // Persist trial end date to localStorage so timer continues on logout
  useEffect(() => {
    if (trialStatus?.trialEndDate) {
      setTrialEndDate(trialStatus.trialEndDate);
    }
  }, [trialStatus?.trialEndDate, setTrialEndDate]);

  // Initialize trial for new users (trialStatus === null means no user record)
  useEffect(() => {
    if (!isReady || !userId || !user || initRef.current) return;
    if (isPortalClient) return;
    if (sessionInfo === undefined) return;
    if (trialStatus !== null) return;

    initRef.current = true;
    initializeTrial({
      clerkId: userId,
      email: user.primaryEmailAddress?.emailAddress || "",
      name: user.fullName || user.firstName || user.username || "User",
    }).catch((error) => {
      console.error("Failed to initialize trial:", error);
      initRef.current = false;
    });
  }, [isReady, userId, user, trialStatus, sessionInfo, isPortalClient, initializeTrial]);

  // Show toast once if trial expired
  const trialExpiredToastShown = useRef(false);
  useEffect(() => {
    if (trialStatus && trialStatus.hasAccess === false && !trialExpiredToastShown.current) {
      trialExpiredToastShown.current = true;
      toast.error("Trial Expired", {
        description: "Your 14-day free trial has ended. Please subscribe to continue using LegalFlow.",
        duration: 10000,
      });
    }
  }, [trialStatus]);

  // One-time welcome toast for fresh trials
  useEffect(() => {
    if (!isReady || !userId || !trialStatus) return;
    if (!trialStatus.isTrialActive) return;

    const freshWindowMs = 10 * 60 * 1000;
    const isFresh = Date.now() - trialStatus.trialStartDate < freshWindowMs;
    const key = `trial_welcome_${userId}_${trialStatus.trialStartDate}`;
    if (isFresh && !localStorage.getItem(key)) {
      const end = new Date(trialStatus.trialEndDate);
      toast.success("Your 14-day free trial is active", {
        description: `Ends on ${end.toLocaleDateString()}. Enjoy full access.`,
        action: {
          label: "Manage plan",
          onClick: () => navigate("/subscribe"),
        },
        duration: 4000,
      });
      localStorage.setItem(key, "1");
    }
  }, [isReady, userId, trialStatus, navigate]);

  // Only block while Clerk itself is loading
  if (!isReady || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <LoadingSpinner />
      </div>
    );
  }

  // Read-only banner when backend denies access (respects grace period via hasAccess)
  const isReadOnly = trialStatus && trialStatus.hasAccess === false;

  if (isReadOnly) {
    return (
      <>
        <div className="bg-amber-500 border-b border-amber-600 px-4 py-2.5 text-center">
          <p className="text-sm font-medium text-white">
            Trial expired — your data is preserved in read-only mode.{' '}
            <button
              onClick={() => navigate("/subscribe")}
              className="underline underline-offset-2 font-semibold hover:text-amber-100"
            >
              Subscribe to regain full access
            </button>
          </p>
        </div>
        {children}
      </>
    );
  }

  // Render children immediately — trial status loads in the background
  return <>{children}</>;
};
