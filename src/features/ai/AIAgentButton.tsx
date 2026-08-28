import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sparkles, Activity } from "lucide-react";
import { AIAgentDialog } from "./AIAgentDialog";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { useAuth } from "@clerk/clerk-react";

interface AIAgentButtonProps {
  variant?: "default" | "icon";
}

export function AIAgentButton({ variant = "default" }: AIAgentButtonProps) {
  const [open, setOpen] = useState(false);
  const { userId } = useAuth();
  
  // Get real-time alert count
  const scanData = useQuery(
    api.aiAgent.comprehensiveScan.scan,
    userId ? {} : "skip"
  );

  const criticalAlerts = scanData?.criticalAlerts?.filter((a: any) => 
    a.severity === "critical" || a.severity === "high"
  ) || [];
  const alertCount = criticalAlerts.length;
  const hasAlerts = alertCount > 0;

  if (variant === "icon") {
    return (
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="relative p-2 rounded-full hover:bg-[var(--color-bg)] transition-colors"
          aria-label="Open AI assistant"
        >
          <Sparkles className="h-5 w-5" style={{ color: "var(--color-text-secondary)" }} />
          {hasAlerts && (
            <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[9px] font-bold text-destructive-foreground">
              {alertCount > 9 ? "9+" : alertCount}
            </span>
          )}
        </button>
        {scanData && (
          <div className="absolute -top-1 -right-1 pointer-events-none">
            <Activity className="h-2.5 w-2.5 text-green-500 animate-pulse" />
          </div>
        )}
        <AIAgentDialog open={open} onOpenChange={setOpen} />
      </div>
    );
  }

  return (
    <div className="relative">
      <Button
        onClick={() => setOpen(true)}
        className="relative overflow-hidden group"
        variant={hasAlerts ? "destructive" : "default"}
      >
        <Sparkles className="h-4 w-4 mr-2 animate-pulse" />
        AI Insight
        {hasAlerts && (
          <Badge 
            variant="secondary" 
            className="ml-2 animate-pulse bg-white text-red-600"
          >
            {alertCount}
          </Badge>
        )}
        <span className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-500 opacity-0 group-hover:opacity-20 transition-opacity" />
      </Button>
      
      {scanData && (
        <div className="absolute -top-1 -right-1">
          <Activity className="h-3 w-3 text-green-500 animate-pulse" />
        </div>
      )}

      <AIAgentDialog open={open} onOpenChange={setOpen} />
    </div>
  );
}
