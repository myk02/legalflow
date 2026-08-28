import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { useAuth } from "@clerk/clerk-react";
import { getDisplayDaysRemainingFromParts } from "@/lib/trialTime";
import { Clock, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "react-router-dom";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useTrialCountdown } from "@/hooks/useTrialCountdown";

export const TrialBadge = () => {
  const { userId } = useAuth();
  const navigate = useNavigate();

  const trialStatus = useQuery(
    api.trial.getTrialStatus,
    userId ? { clerkId: userId } : "skip"
  );

  const countdown = useTrialCountdown(trialStatus?.trialEndDate);

  if (trialStatus?.subscriptionStatus === "active") {
    return null;
  }

  if (!trialStatus?.isTrialActive) {
    return null;
  }

  const isExpired = countdown.isExpired;
  const isUrgent = countdown.days <= 3;
  const isWarning = countdown.days <= 7;

  const variant = isExpired
    ? "destructive"
    : isUrgent
    ? "destructive"
    : isWarning
    ? "secondary"
    : "default";

  const displayDaysLeft = getDisplayDaysRemainingFromParts(countdown);

  const text = isExpired
    ? "Trial Expired"
    : isUrgent
    ? `${countdown.days}d ${countdown.hours}h ${countdown.minutes}m ${countdown.seconds}s`
    : isWarning
    ? `${countdown.days}d ${countdown.hours}h ${countdown.minutes}m`
    : `${displayDaysLeft}d left`;

  const Icon = isExpired ? Zap : Clock;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge
          variant={variant}
          className={`cursor-pointer gap-1 font-mono text-xs ${
            isUrgent ? "animate-pulse" : isWarning ? "animate-bounce" : ""
          }`}
          onClick={() => navigate("/subscribe")}
        >
          <Icon className={`h-3 w-3 ${isUrgent ? "animate-spin" : ""}`} />
          {text}
        </Badge>
      </TooltipTrigger>
      <TooltipContent>
        <div className="text-sm">
          <p className="font-semibold">
            {isExpired ? "Trial Expired" : "Free Trial Active"}
          </p>
          <p className="text-muted-foreground font-mono">
            {isExpired
              ? "Subscribe to continue using LegalFlow"
              : `${displayDaysLeft} days, ${countdown.hours} hours, ${countdown.minutes} minutes, ${countdown.seconds} seconds remaining`}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Click to manage subscription
          </p>
        </div>
      </TooltipContent>
    </Tooltip>
  );
};
