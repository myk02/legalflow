import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { useAuth, useUser } from "@clerk/clerk-react";
import { useEffect, useState } from "react";
import React from "react";
import { Clock, AlertTriangle, Zap } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { toast } from "@/components/ui/sonner";
import { getDisplayDaysRemainingFromMs } from "@/lib/trialTime";
import { usePersistentTrialTimer } from "@/hooks/usePersistentTrialTimer";

export const TrialCountdown = () => {
  const { userId } = useAuth();
  const { user, isLoaded } = useUser();
  const navigate = useNavigate();
  const initializeTrial = useMutation(api.trial.initializeTrial);
  const { countdown, setTrialEndDate, hasStoredTrial } = usePersistentTrialTimer();

  // Get trial status from database (server time)
  const trialStatus = useQuery(
    api.trial.getTrialStatus,
    userId ? { clerkId: userId } : "skip"
  );

  // Sync server trial end date to localStorage
  useEffect(() => {
    if (trialStatus?.trialEndDate) {
      setTrialEndDate(trialStatus.trialEndDate);
    }
  }, [trialStatus?.trialEndDate, setTrialEndDate]);

  // Track loading timeout
  const [loadingTimeout, setLoadingTimeout] = useState(false);

  useEffect(() => {
    if (trialStatus === undefined || trialStatus === null) {
      const timer = setTimeout(() => {
        setLoadingTimeout(true);
      }, 5000); // 5 second timeout

      return () => clearTimeout(timer);
    } else {
      setLoadingTimeout(false);
    }
  }, [trialStatus]);

  // Manual trial creation with user action
  const forceCreateTrial = async () => {
    if (!userId || !user) return;

    try {
      await initializeTrial({
        clerkId: userId,
        email: user.primaryEmailAddress?.emailAddress || "",
        name: user.fullName || user.firstName || "User",
      });
      setTimeout(() => window.location.reload(), 500);
    } catch (error) {
      console.error("Manual trial creation failed:", error);
      toast.error("Failed to initialize trial. Please refresh the page.");
    }
  };

  // Don't show if user has active subscription
  if (trialStatus && trialStatus.subscriptionStatus === "active") {
    return null;
  }

  // Show loading state only if trial status is undefined (still loading) and no stored trial
  if ((trialStatus === undefined || trialStatus === null) && !hasStoredTrial) {
    return (
      <Card className="bg-gradient-to-r from-blue-500 to-cyan-500 text-white border-0 shadow-lg mb-6">
        <CardContent className="p-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Clock className="h-6 w-6 animate-spin" />
              <div>
                <h3 className="font-playfair text-lg font-bold">
                  {loadingTimeout ? "Still Loading..." : "Loading Trial Status..."}
                </h3>
                <p className="text-sm opacity-90">
                  {loadingTimeout ? "Taking longer than expected" : "Please wait"}
                </p>
              </div>
            </div>
            {loadingTimeout && (
              <Button
                onClick={forceCreateTrial}
                variant="outline"
                size="sm"
                className="bg-white text-blue-600 hover:bg-gray-100 border-0 font-semibold shrink-0"
              >
                Retry
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  // Determine urgency level
  const isExpired = countdown.isExpired;
  const daysLeftForUi = hasStoredTrial
    ? getDisplayDaysRemainingFromMs(countdown.timeRemainingMs)
    : trialStatus?.timeRemainingMs !== undefined
      ? getDisplayDaysRemainingFromMs(trialStatus.timeRemainingMs)
      : trialStatus?.days || 0;
  const isUrgent = daysLeftForUi <= 3;
  const isWarning = daysLeftForUi <= 7;

  // Color scheme based on urgency
  const bgColor = isExpired
    ? "bg-gradient-to-r from-red-500 to-orange-500"
    : isUrgent
      ? "bg-gradient-to-r from-orange-500 to-yellow-500"
      : isWarning
        ? "bg-gradient-to-r from-blue-500 to-cyan-500"
        : "bg-gradient-to-r from-emerald-500 to-teal-500";

  const labelColor = isExpired ? "text-red-50" : "text-white/80";

  return (
    <Card
      className={`w-full max-w-3xl mx-auto ${bgColor} text-white/90 border border-white/10 shadow-md rounded-2xl mb-6 animate-fade-in`}
    >
      <CardContent className="px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {isExpired ? (
              <AlertTriangle className="h-6 w-6 shrink-0" />
            ) : (
              <Clock className="h-6 w-6 shrink-0" />
            )}
            <div>
              <p className={`text-xs uppercase tracking-[0.2em] font-semibold ${labelColor}`}>
                {isExpired ? "Trial Ended" : "Free Trial Ends In"}
              </p>
              <div className="flex items-center gap-2 font-mono text-lg sm:text-xl md:text-2xl tabular-nums">
                {["days", "hours", "mins", "secs"].map((label, index) => {
                  const value = [
                    countdown.days,
                    countdown.hours,
                    countdown.minutes,
                    countdown.seconds,
                  ][index];
                  return (
                    <div key={label} className="flex items-center gap-2">
                      <div className="text-center">
                        <div className="font-semibold text-white drop-shadow-sm leading-none">
                          {String(value).padStart(2, "0")}
                        </div>
                        <div className="text-[10px] uppercase tracking-[0.25em] text-white/75">
                          {label}
                        </div>
                      </div>
                      {index !== 3 && <span className="text-white/60 text-base">:</span>}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          <Button
            size="sm"
            variant="secondary"
            className="bg-white/15 text-white border border-white/20 hover:bg-white/25 hover:text-white shrink-0"
            onClick={() => navigate("/subscribe")}
          >
            <Zap className="h-4 w-4 mr-1.5" />
            {isExpired ? "Subscribe" : "Upgrade"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
