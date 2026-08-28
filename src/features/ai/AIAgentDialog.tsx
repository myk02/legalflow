import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Loader2, RefreshCw, X, Sparkles } from "lucide-react";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { PracticeHealthScore } from "./agent/PracticeHealthScore";
import { CriticalAlertsPanel } from "./agent/CriticalAlertsPanel";
import { AnalysisPanel } from "./agent/AnalysisPanel";
import { QuickActionsPanel } from "./agent/QuickActionsPanel";
import { ActivityStream } from "./agent/ActivityStream";
import { NaturalLanguageQuery } from "./NaturalLanguageQuery";
import { PredictionsPanel } from "./PredictionsPanel";
import { AutomationPanel } from "./AutomationPanel";

interface AIAgentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AIAgentDialog({ open, onOpenChange }: AIAgentDialogProps) {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // Fetch comprehensive data
  const scanData = useQuery(api.aiAgent.comprehensiveScan.scan, {});

  // Track real data freshness: Convex updates scanData whenever any
  // underlying figure changes.
  useEffect(() => {
    if (scanData) {
      setLastUpdated(new Date());
      setIsAnalyzing(false);
    }
  }, [scanData]);

  const handleRefresh = () => {
    // Bumping the key remounts every panel, so each child re-subscribes and
    // shows its own loading state while Convex re-resolves its queries.
    setIsAnalyzing(true);
    setRefreshKey((k) => k + 1);
    // The initial-load spinner covers the whole dialog only until the first
    // scan arrives; afterwards panels handle their own loading states.
    setTimeout(() => setIsAnalyzing(false), 600);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-7xl h-[90vh] p-0 gap-0 overflow-hidden flex flex-col">
        {/* Header */}
        <DialogHeader className="p-2 border-b flex flex-row items-center justify-between space-y-0">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary animate-pulse" />
            <DialogTitle className="text-xl font-semibold">
              Practice Intelligence Agent
            </DialogTitle>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">
              {lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString()}` : "Loading…"}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={isAnalyzing}
              className="btn-compact"
            >
              {isAnalyzing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onOpenChange(false)}
              className="h-8 w-8"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {isAnalyzing && !scanData ? (
            <div className="h-full flex items-center justify-center">
              <div className="text-center space-y-2">
                <Loader2 className="h-12 w-12 animate-spin mx-auto text-primary" />
                <div className="space-y-2">
                  <p className="text-lg font-medium">Analyzing your practice...</p>
                  <p className="text-sm text-muted-foreground">
                    Scanning clients, matters, calendar, billing, and more
                  </p>
                </div>
              </div>
            </div>
          ) : scanData ? (
            <div key={refreshKey} className="h-full flex flex-col">
              {/* Natural Language Query */}
              <div className="p-2 border-b bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20">
                <NaturalLanguageQuery />
              </div>

              {/* Practice Health Score */}
              <div className="p-2 border-b">
                <PracticeHealthScore data={scanData} />
              </div>

              {/* Predictions Panel */}
              <div className="p-2 border-b bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-950/20 dark:to-pink-950/20">
                <div className="mb-2">
                  <h3 className="text-sm font-semibold flex items-center gap-2">
                    ?? Predictive Insights
                    <span className="text-xs text-muted-foreground font-normal">
                      Forecast risks before they happen
                    </span>
                  </h3>
                </div>
                <PredictionsPanel />
              </div>

              {/* Automation Panel */}
              <div className="p-2 border-b bg-gradient-to-r from-indigo-50 to-blue-50 dark:from-indigo-950/20 dark:to-blue-950/20">
                <div className="mb-2">
                  <h3 className="text-sm font-semibold flex items-center gap-2">
                    ? Automated Workflows
                    <span className="text-xs text-muted-foreground font-normal">
                      Let AI handle routine tasks
                    </span>
                  </h3>
                </div>
                <AutomationPanel />
              </div>

              {/* Three-panel layout */}
              <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-2 p-2 overflow-hidden">
                {/* Left: Critical Alerts */}
                <div className="overflow-y-auto">
                  <CriticalAlertsPanel data={scanData} />
                </div>

                {/* Center: Analysis */}
                <div className="overflow-y-auto">
                  <AnalysisPanel data={scanData} />
                </div>

                {/* Right: Quick Actions */}
                <div className="overflow-y-auto">
                  <QuickActionsPanel data={scanData} />
                </div>
              </div>

              {/* Bottom: Activity Stream */}
              <div className="border-t p-2">
                <ActivityStream />
              </div>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center">
              <div className="text-center text-muted-foreground">
                <p>Unable to load practice data</p>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
