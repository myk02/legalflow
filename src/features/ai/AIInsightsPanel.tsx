import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AlertCircle,
  TrendingUp,
  DollarSign,
  Clock,
  X,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { useUser } from "@clerk/clerk-react";
import { Link } from "react-router-dom";
import { toast } from "@/components/ui/sonner";

export const AIInsightsPanel = () => {
  const { user } = useUser();
  const insights = useQuery(api.ai.insights.getActiveInsights, {
    userId: user?.id || "",
  });
  const dismissInsight = useMutation(api.ai.insights.dismissInsight);

  const handleDismiss = async (id: string) => {
    try {
      await dismissInsight({ id: id as any });
      toast.success("Insight dismissed");
    } catch (error) {
      toast.error("Failed to dismiss");
    }
  };

  const getInsightIcon = (type: string) => {
    switch (type) {
      case "deadline_risk":
        return AlertCircle;
      case "time_loss":
        return DollarSign;
      case "profitability":
        return TrendingUp;
      default:
        return Sparkles;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return "border-red-500 from-red-500/10";
      case "medium":
        return "border-amber-500 from-amber-500/10";
      case "low":
        return "border-blue-500 from-blue-500/10";
      default:
        return "border-purple-500 from-purple-500/10";
    }
  };

  const getPriorityBadgeColor = (priority: string) => {
    switch (priority) {
      case "high":
        return "bg-red-500/10 text-red-500 border-red-500/20";
      case "medium":
        return "bg-amber-500/10 text-amber-500 border-amber-500/20";
      case "low":
        return "bg-blue-500/10 text-blue-500 border-blue-500/20";
      default:
        return "bg-purple-500/10 text-purple-500 border-purple-500/20";
    }
  };

  if (!insights || insights.length === 0) return null;

  return (
    <div className="space-y-2">
      {insights.map((insight) => {
        const Icon = getInsightIcon(insight.type);
        const colorClasses = getPriorityColor(insight.priority);
        const badgeColor = getPriorityBadgeColor(insight.priority);

        return (
          <Card
            key={insight._id}
            className={`border-l-4 bg-gradient-to-r to-transparent animate-in slide-in-from-top ${colorClasses}`}
          >
            <CardContent className="p-2">
              <div className="flex items-start gap-2">
                <Icon
                  className={`h-5 w-5 flex-shrink-0 mt-0.5 ${
                    insight.priority === "high"
                      ? "text-red-500"
                      : insight.priority === "medium"
                      ? "text-amber-500"
                      : "text-blue-500"
                  }`}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-sm">{insight.title}</span>
                    <Badge
                      variant="outline"
                      className={`text-[10px] ${badgeColor}`}
                    >
                      {insight.priority.toUpperCase()}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {insight.description}
                  </p>
                  {insight.actionable && insight.actionUrl && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="mt-2 h-7 px-2"
                      asChild
                    >
                      <Link to={insight.actionUrl}>
                        {insight.actionLabel || "Take Action"}
                        <ArrowRight className="h-3 w-3 ml-1" />
                      </Link>
                    </Button>
                  )}
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-6 w-6 p-0"
                  onClick={() => handleDismiss(insight._id)}
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
};
