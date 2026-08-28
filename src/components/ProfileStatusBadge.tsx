import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { useAuth } from "@clerk/clerk-react";
import { Badge } from "@/components/ui/badge";
import React from "react";
import { Crown, Sparkles } from "lucide-react";

/**
 * Small overlay badge for the profile (UserButton) avatar indicating plan status.
 * - Premium: active subscription
 * - Free Trial: trial active
 * - Expired: trial ended and no active subscription (edge, usually blocked by TrialGuard)
 */
type ProfileStatusBadgeProps = { className?: string };
export const ProfileStatusBadge = ({ className }: ProfileStatusBadgeProps) => {
  const { userId } = useAuth();
  const trialStatus = useQuery(
    api.trial.getTrialStatus,
    userId ? { clerkId: userId } : "skip"
  );

  if (trialStatus === undefined || !userId) return null; // loading or not signed in

  const isPremium = trialStatus.subscriptionStatus === "active";
  const isTrial = trialStatus.isTrialActive && !isPremium;
  const isExpired = !isPremium && !isTrial;

  if (!isPremium && !isTrial && !isExpired) return null;

  let label: string;
  let variant: "default" | "secondary" | "destructive" | "outline" = "secondary";
  let Icon: React.ComponentType<{ className?: string }> = Sparkles;
  let extraClasses = "";

  if (isPremium) {
    label = "Premium";
    variant = "default";
    Icon = Crown;
    extraClasses = "bg-emerald-600 text-white border-transparent shadow-sm";
  } else if (isTrial) {
    label = "Free Trial";
    variant = "secondary";
    Icon = Sparkles;
    extraClasses = "bg-emerald-600 text-white border-transparent shadow-sm";
  } else {
    label = "Expired";
    variant = "destructive";
    Icon = Crown;
    extraClasses = "";
  }

  return (
    <div className={"absolute -top-1 -right-1 pointer-events-none z-10 " + (className ?? "")}>
      <Badge
        variant={variant}
        className={
          "px-1.5 py-0 h-5 text-[10px] leading-none rounded-full shadow-md flex items-center gap-1 select-none transition-transform duration-200 will-change-transform " +
          (isPremium ? "animate-none hover:scale-105 " : isTrial ? "animate-pulse " : "") +
          extraClasses
        }
      >
        <Icon className="h-3 w-3" />
        <span className="font-medium hidden sm:inline">{label}</span>
        <span className="font-medium sm:hidden">{isPremium ? "Pro" : isTrial ? "Trial" : "Expired"}</span>
      </Badge>
    </div>
  );
};

export default ProfileStatusBadge;
