/**
 * Matter Intelligence Panel
 * Shows AI predictions and analytics for matters
 */

import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  TrendingUp,
  TrendingDown,
  Clock,
  DollarSign,
  AlertTriangle,
  Target,
  Sparkles,
  Calendar,
} from "lucide-react";
import { Id } from "@convex/_generated/dataModel";

interface MatterIntelligencePanelProps {
  matterId: Id<"matters">;
}

export const MatterIntelligencePanel = ({ matterId }: MatterIntelligencePanelProps) => {
  const prediction = useQuery(api.ai.matterIntelligenceHelpers.getLatestPrediction, { matterId });
  const profitability = useQuery(api.ai.matterIntelligenceHelpers.calculateProfitability, { matterId });
  const similarCases = useQuery(api.ai.matterIntelligenceHelpers.findSimilarCases, { matterId });

  if (!prediction && !profitability) {
    return (
      <Card className="legal-panel legal-panel--static border-0 shadow-none">
        <CardContent className="p-2 text-center text-muted-foreground">
          <Sparkles className="h-8 w-8 mx-auto mb-2 text-purple-500 animate-pulse" />
          <p>AI analysis not available yet.</p>
        </CardContent>
      </Card>
    );
  }

  const analysis = prediction && "analysis" in prediction ? prediction.analysis : null;

  return (
    <div className="space-y-2">
      {/* AI Prediction Summary */}
      {analysis && (
        <Card className="legal-panel legal-panel--static border-0 shadow-none">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-purple-500" />
                AI Case Prediction
              </CardTitle>
              <Badge variant="outline" className="text-xs">
                {(analysis.confidence * 100).toFixed(0)}% confident
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {/* Timeline Prediction */}
            {analysis.timeline && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Estimated Completion</span>
                  <span className="font-medium">
                    {analysis.timeline.estimatedMonths} months
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Calendar className="h-3 w-3" />
                  <span>Current Phase: {analysis.timeline.currentPhase}</span>
                </div>
                {analysis.timeline.nextMilestone && (
                  <div className="flex items-center gap-2 text-xs">
                    <Target className="h-3 w-3 text-blue-500" />
                    <span>{analysis.timeline.nextMilestone}</span>
                  </div>
                )}
              </div>
            )}

            {/* Outcome Prediction */}
            {analysis.outcome && (
              <div className="space-y-2">
                <div className="text-sm font-medium">Outcome Probabilities</div>
                <div className="space-y-2">
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span>Settlement</span>
                      <span className="font-medium">
                        {(analysis.outcome.settlementProbability * 100).toFixed(0)}%
                      </span>
                    </div>
                    <Progress
                      value={analysis.outcome.settlementProbability * 100}
                      className="h-2"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span>Trial</span>
                      <span className="font-medium">
                        {(analysis.outcome.trialProbability * 100).toFixed(0)}%
                      </span>
                    </div>
                    <Progress
                      value={analysis.outcome.trialProbability * 100}
                      className="h-2"
                    />
                  </div>
                </div>
                {analysis.outcome.predictedSettlementRange && (
                  <div className="mt-3 p-2 bg-green-500/10 rounded-lg border border-green-500/20">
                    <div className="text-xs text-muted-foreground mb-1">
                      Predicted Settlement Range
                    </div>
                    <div className="text-lg font-bold text-green-500">
                      ${analysis.outcome.predictedSettlementRange.min.toLocaleString()} - $
                      {analysis.outcome.predictedSettlementRange.max.toLocaleString()}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Risk Factors */}
            {analysis.riskFactors && analysis.riskFactors.length > 0 && (
              <div className="space-y-2">
                <div className="text-sm font-medium flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                  Risk Factors
                </div>
                {analysis.riskFactors.map((risk: any, idx: number) => (
                  <div
                    key={idx}
                    className={`p-2 rounded-lg border text-xs ${
                      risk.severity === "high"
                        ? "bg-red-500/10 border-red-500/20"
                        : "bg-amber-500/10 border-amber-500/20"
                    }`}
                  >
                    <div className="font-medium">{risk.factor}</div>
                    <div className="text-muted-foreground mt-1">{risk.impact}</div>
                  </div>
                ))}
              </div>
            )}

            {/* Recommendations */}
            {analysis.recommendations && analysis.recommendations.length > 0 && (
              <div className="space-y-2">
                <div className="text-sm font-medium">AI Recommendations</div>
                <ul className="space-y-1">
                  {analysis.recommendations.map((rec: string, idx: number) => (
                    <li key={idx} className="text-xs text-muted-foreground flex items-start gap-2">
                      <span className="text-purple-500" aria-hidden>•</span>
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Profitability Analysis */}
      {profitability && (
        <Card className="legal-panel legal-panel--static border-0 shadow-none">
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-green-500" />
              Profitability Analysis
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <div className="text-xs text-muted-foreground">Total Hours</div>
                <div className="text-lg font-bold">{profitability.totalHours.toFixed(1)}h</div>
              </div>
              <div className="space-y-1">
                <div className="text-xs text-muted-foreground">Billed Amount</div>
                <div className="text-lg font-bold text-green-500">
                  ${profitability.billedAmount.toLocaleString()}
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-xs text-muted-foreground">Unbilled</div>
                <div className="text-lg font-bold text-amber-500">
                  ${profitability.unbilledAmount.toLocaleString()}
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-xs text-muted-foreground">Outstanding</div>
                <div className="text-lg font-bold text-blue-500">
                  ${profitability.outstanding.toLocaleString()}
                </div>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-border">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Collection Rate</span>
                <span className="font-medium flex items-center gap-1">
                  {profitability.collectionRate > 80 ? (
                    <TrendingUp className="h-3 w-3 text-green-500" />
                  ) : (
                    <TrendingDown className="h-3 w-3 text-red-500" />
                  )}
                  {profitability.collectionRate.toFixed(1)}%
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Similar Cases */}
      {similarCases && similarCases.length > 0 && (
        <Card className="legal-panel legal-panel--static border-0 shadow-none">
          <CardHeader>
            <CardTitle className="text-sm">Similar Cases Comparison</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {similarCases.slice(0, 3).map((similar) => (
                <div key={similar.matterId} className="p-2 bg-muted/50 rounded-lg">
                  <div className="text-sm font-medium mb-2">{similar.title}</div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {similar.durationDays && (
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {Math.floor(similar.durationDays)} days
                      </div>
                    )}
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <DollarSign className="h-3 w-3" />
                      ${similar.totalBilled.toLocaleString()}
                    </div>
                  </div>
                  <Badge variant="outline" className="mt-2 text-[10px]">
                    {similar.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
