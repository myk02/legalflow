import { Card } from "@/components/ui/card";
import { CompactBadge } from "@/components/compact";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

interface PracticeHealthScoreProps {
  data: any;
}

export function PracticeHealthScore({ data }: PracticeHealthScoreProps) {
  const score = data.healthScore || 0;
  const summary = data.executiveSummary || {};
  
  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-500";
    if (score >= 60) return "text-yellow-500";
    return "text-red-500";
  };

  const getScoreBadge = (score: number) => {
    if (score >= 80) return { variant: "success" as const, label: "Excellent" };
    if (score >= 60) return { variant: "warning" as const, label: "Good" };
    return { variant: "danger" as const, label: "Needs Attention" };
  };

  const badge = getScoreBadge(score);

  return (
    <Card className="p-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {/* Score Circle */}
          <div className="relative h-20 w-20">
            <svg className="transform -rotate-90 h-20 w-20">
              <circle
                cx="40"
                cy="40"
                r="32"
                stroke="currentColor"
                strokeWidth="6"
                fill="none"
                className="text-muted"
              />
              <circle
                cx="40"
                cy="40"
                r="32"
                stroke="currentColor"
                strokeWidth="6"
                fill="none"
                strokeDasharray={`${(score / 100) * 201} 201`}
                className={getScoreColor(score)}
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className={`text-2xl font-bold ${getScoreColor(score)}`}>
                {score}
              </span>
            </div>
          </div>

          {/* Summary */}
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-lg font-semibold">Practice Health Score</h3>
              <CompactBadge variant={badge.variant} size="xs">
                {badge.label}
              </CompactBadge>
            </div>
            <p className="text-sm text-muted-foreground">
              {summary.headline || "Analyzing your practice performance..."}
            </p>
          </div>
        </div>

        {/* Key Metrics */}
        <div className="flex gap-2">
          {summary.keyMetrics?.slice(0, 3).map((metric: any, i: number) => (
            <div key={i} className="text-center">
              <div className="flex items-center justify-center mb-1">
                {metric.trend === "up" ? (
                  <TrendingUp className="h-4 w-4 text-green-500" />
                ) : metric.trend === "down" ? (
                  <TrendingDown className="h-4 w-4 text-red-500" />
                ) : (
                  <Minus className="h-4 w-4 text-muted-foreground" />
                )}
              </div>
              <div className="text-xl font-bold">{metric.value}</div>
              <div className="text-xs text-muted-foreground">{metric.label}</div>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}
