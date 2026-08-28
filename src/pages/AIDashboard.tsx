import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { AIFeatureGuard } from "@/components/AIFeatureGuard";
import { NaturalLanguageQuery } from "@/features/ai/NaturalLanguageQuery";
import { AIAgentDialog } from "@/features/ai/AIAgentDialog";
import { Bot, AlertTriangle, CheckCircle2, ArrowRight, Loader2, ShieldCheck } from "lucide-react";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";

function HealthDot({ score }: { score: number }) {
  const color =
    score >= 80 ? "bg-green-500" : score >= 60 ? "bg-yellow-500" : "bg-red-500";
  return (
    <span className="inline-flex items-center gap-2">
      <span className={`h-2 w-2 rounded-full ${color}`} />
      <span className="text-sm font-semibold">{score}</span>
      <span className="text-xs text-muted-foreground">health</span>
    </span>
  );
}

const AIDashboard = () => {
  const settings = useQuery(api.settings.get);
  const firmName = settings?.firmName || "your firm";
  const [agentOpen, setAgentOpen] = useState(false);

  // Live practice intelligence powers the compact status bar.
  const scanData = useQuery(api.aiAgent.comprehensiveScan.scan, {});

  const { criticalCount, topPriority } = useMemo(() => {
    const critical = (scanData?.criticalAlerts ?? []).filter(
      (a: { severity: string }) => a.severity === "critical" || a.severity === "high"
    );
    return {
      criticalCount: critical.length,
      topPriority:
        (scanData?.executiveSummary?.topPriorities ?? [])[0] ??
        null,
    };
  }, [scanData]);

  return (
    <AIFeatureGuard>
      <div className="mx-auto max-w-2xl space-y-2 pb-8">
        {/* Header */}
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-accent/20 bg-accent/10 px-3 py-1.5 text-xs font-medium text-accent">
            <Bot className="h-3.5 w-3.5" />
            AI command center
          </div>
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
            Ask your practice anything
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Answers grounded in {firmName}'s live data.
          </p>
        </div>

        {/* Primary action */}
        <NaturalLanguageQuery
          suggestions={[
            "Overdue matters",
            "Revenue this month",
            "At-risk clients",
            "Today's appointments",
          ]}
        />

        {/* Live status — one line, details in the agent */}
        <div className="rounded-xl border bg-card px-4 py-3">
          {!scanData ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Checking your practice…
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <div className="flex min-w-0 flex-wrap items-center gap-x-5 gap-y-1.5">
                <HealthDot score={scanData.healthScore ?? 0} />
                {criticalCount > 0 ? (
                  <span className="inline-flex items-center gap-1.5 text-sm">
                    <AlertTriangle className="h-4 w-4 text-destructive" />
                    <span className="font-medium">{criticalCount}</span>
                    <span className="text-muted-foreground">
                      alert{criticalCount === 1 ? "" : "s"} need action
                    </span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                    Nothing critical
                  </span>
                )}
                {topPriority && (
                  <span className="hidden truncate text-sm text-muted-foreground md:inline md:max-w-[16rem]">
                    Priority: <span className="text-foreground">{topPriority}</span>
                  </span>
                )}
              </div>
              <Button variant="outline" size="sm" onClick={() => setAgentOpen(true)}>
                Full analysis
                <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
              </Button>
            </div>
          )}
        </div>

        {/* Trust footnote */}
        <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5 text-green-600" />
          Never trained on your data · every request logged ·{" "}
          <Link to="/settings/account" className="underline">
            manage AI access
          </Link>
        </p>

        {/* Full intelligence agent */}
        <AIAgentDialog open={agentOpen} onOpenChange={setAgentOpen} />
      </div>
    </AIFeatureGuard>
  );
};

export default AIDashboard;
