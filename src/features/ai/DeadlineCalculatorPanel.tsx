/**
 * Deadline Calculator Panel
 * Shows AI-calculated deadlines and risk assessment
 */

import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  AlertTriangle,
  Calendar,
  Clock,
  AlertCircle,
  CheckCircle2,
  TrendingUp,
} from "lucide-react";
import { Id } from "@convex/_generated/dataModel";
import { format, formatDistanceToNow } from "date-fns";

interface DeadlineCalculatorPanelProps {
  matterId: Id<"matters">;
}

export const DeadlineCalculatorPanel = ({ matterId }: DeadlineCalculatorPanelProps) => {
  const deadlines = useQuery(api.ai.deadlineCalculatorHelpers.getDeadlines, { matterId });
  const riskScore = useQuery(api.ai.deadlineCalculatorHelpers.calculateRiskScore, { matterId });

  if (!deadlines || deadlines.length === 0) {
    return null;
  }

  const getRiskColor = (level: string) => {
    switch (level) {
      case "critical":
        return "text-red-500 bg-red-500/10 border-red-500/20";
      case "high":
        return "text-amber-500 bg-amber-500/10 border-amber-500/20";
      case "medium":
        return "text-blue-500 bg-blue-500/10 border-blue-500/20";
      default:
        return "text-green-500 bg-green-500/10 border-green-500/20";
    }
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case "critical":
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      case "high":
        return <AlertTriangle className="h-4 w-4 text-amber-500" />;
      default:
        return <Clock className="h-4 w-4 text-blue-500" />;
    }
  };

  const sortedDeadlines = [...deadlines].sort((a, b) => a.dueDate - b.dueDate);
  const now = Date.now();

  return (
    <div className="space-y-2">
      {/* Risk Score Card */}
      {riskScore && (
        <Card className="legal-panel legal-panel--static border-0 shadow-none">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
                Deadline Risk Assessment
              </CardTitle>
              <Badge className={getRiskColor(riskScore.riskLevel)}>
                {riskScore.riskLevel.toUpperCase()}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            <div>
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="text-muted-foreground">Risk Score</span>
                <span className="font-bold">{riskScore.riskScore}/100</span>
              </div>
              <Progress 
                value={riskScore.riskScore} 
                className={`h-2 ${
                  riskScore.riskScore > 60 ? '[&>div]:bg-red-500' : 
                  riskScore.riskScore > 30 ? '[&>div]:bg-amber-500' : 
                  '[&>div]:bg-green-500'
                }`}
              />
            </div>

            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="p-2 bg-red-500/10 rounded-lg">
                <div className="text-lg font-bold text-red-500">{riskScore.criticalCount}</div>
                <div className="text-[10px] text-muted-foreground">Critical</div>
              </div>
              <div className="p-2 bg-amber-500/10 rounded-lg">
                <div className="text-lg font-bold text-amber-500">{riskScore.highCount}</div>
                <div className="text-[10px] text-muted-foreground">High</div>
              </div>
              <div className="p-2 bg-blue-500/10 rounded-lg">
                <div className="text-lg font-bold text-blue-500">{riskScore.mediumCount}</div>
                <div className="text-[10px] text-muted-foreground">Medium</div>
              </div>
              <div className="p-2 bg-green-500/10 rounded-lg">
                <div className="text-lg font-bold text-green-500">{riskScore.lowCount}</div>
                <div className="text-[10px] text-muted-foreground">Low</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Upcoming Deadlines */}
      <Card className="legal-panel legal-panel--static border-0 shadow-none">
        <CardHeader>
          <CardTitle className="text-sm flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Upcoming Deadlines ({sortedDeadlines.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {sortedDeadlines.slice(0, 5).map((deadline) => {
              const isOverdue = deadline.dueDate < now;
              const daysUntil = Math.ceil((deadline.dueDate - now) / (1000 * 60 * 60 * 24));
              
              return (
                <div
                  key={deadline._id}
                  className={`p-2 rounded-lg border ${
                    isOverdue
                      ? 'bg-red-500/10 border-red-500/20'
                      : daysUntil <= 3
                      ? 'bg-amber-500/10 border-amber-500/20'
                      : 'bg-muted/50 border-border'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        {getPriorityIcon(deadline.priority)}
                        <span className="font-medium text-sm">{deadline.title}</span>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {deadline.description}
                      </div>
                    </div>
                    <div className="text-right ml-3">
                      <div className={`text-sm font-medium ${isOverdue ? 'text-red-500' : ''}`}>
                        {format(new Date(deadline.dueDate), 'MMM d, yyyy')}
                      </div>
                      <div className={`text-xs ${isOverdue ? 'text-red-500' : 'text-muted-foreground'}`}>
                        {isOverdue ? 'OVERDUE' : formatDistanceToNow(new Date(deadline.dueDate), { addSuffix: true })}
                      </div>
                    </div>
                  </div>
                  {deadline.status === "Completed" && (
                    <div className="flex items-center gap-1 mt-2 text-xs text-green-500">
                      <CheckCircle2 className="h-3 w-3" />
                      Completed
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {sortedDeadlines.length > 5 && (
            <div className="mt-3 text-center text-xs text-muted-foreground">
              {sortedDeadlines.length - 5} more deadlines...
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
