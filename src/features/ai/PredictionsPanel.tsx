import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertTriangle, TrendingUp, TrendingDown, Users, Briefcase, DollarSign, ArrowRight, Clock } from "lucide-react";
import { Link } from "react-router-dom";
import { CompactBadge } from "@/components/compact";

export function PredictionsPanel() {
  const deadlineRisks = useQuery(api.aiAgent.predictions.predictDeadlineRisks);
  const churnRisks = useQuery(api.aiAgent.predictions.predictClientChurn);
  const revenueForecast = useQuery(api.aiAgent.predictions.forecastRevenue);

  if (!deadlineRisks || !churnRisks || !revenueForecast) {
    return (
      <Card>
        <CardContent className="p-2">
          <div className="text-center text-muted-foreground">
            Loading predictions...
          </div>
        </CardContent>
      </Card>
    );
  }

  const getRiskColor = (level: string) => {
    switch (level) {
      case "critical": return "border-red-500 bg-red-50 dark:bg-red-950/30";
      case "high": return "border-orange-500 bg-orange-50 dark:bg-orange-950/30";
      case "medium": return "border-yellow-500 bg-yellow-50 dark:bg-yellow-950/30";
      default: return "border-blue-500 bg-blue-50 dark:bg-blue-950/30";
    }
  };

  const getRiskBadgeVariant = (level: string) => {
    if (level === "critical" || level === "high") return "danger";
    if (level === "medium") return "warning";
    return "default";
  };

  return (
    <div className="space-y-2">
      {/* Revenue Forecast Card */}
      <Card className="legal-panel legal-panel--static border-0 shadow-none">
        <CardHeader className="pb-3">
          <CardTitle className="legal-panel-title flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-green-500" />
            Revenue Forecast
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div>
            <div className="text-sm text-muted-foreground mb-1">{revenueForecast.month}</div>
            <div className="flex items-baseline gap-2">
              <span className="legal-stat-value">
                ${revenueForecast.projected.toLocaleString()}
              </span>
              <Badge variant="outline" className="text-xs">
                {revenueForecast.confidence}% confidence
              </Badge>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2 border-t">
            <div className="text-center">
              <div className="text-xs text-muted-foreground mb-1">Pessimistic</div>
              <div className="font-medium text-sm">
                ${revenueForecast.scenarios.pessimistic.toLocaleString()}
              </div>
            </div>
            <div className="text-center">
              <div className="text-xs text-muted-foreground mb-1">Realistic</div>
              <div className="font-medium text-sm text-green-600">
                ${revenueForecast.scenarios.realistic.toLocaleString()}
              </div>
            </div>
            <div className="text-center">
              <div className="text-xs text-muted-foreground mb-1">Optimistic</div>
              <div className="font-medium text-sm">
                ${revenueForecast.scenarios.optimistic.toLocaleString()}
              </div>
            </div>
          </div>

          <div className="space-y-1 pt-2 border-t text-xs">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Unbilled Work:</span>
              <span className="font-medium">${revenueForecast.factors.unbilledValue.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Historical Avg:</span>
              <span className="font-medium">${revenueForecast.factors.historicalAverage.toLocaleString()}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Deadline Risk Predictions */}
      {deadlineRisks.length > 0 && (
        <Card className="legal-panel legal-panel--static border-0 shadow-none">
          <CardHeader className="pb-3">
            <CardTitle className="legal-panel-title flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-500" />
              Deadline Risk Predictions
              <CompactBadge variant="danger" size="xs">
                {deadlineRisks.length}
              </CompactBadge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {deadlineRisks.slice(0, 5).map((risk: any) => (
              <div
                key={risk.matterId}
                className={`p-2 rounded-lg border ${getRiskColor(risk.riskLevel)}`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <div className="font-medium text-sm mb-1">{risk.matterTitle}</div>
                    <div className="flex items-center gap-2">
                      <CompactBadge variant={getRiskBadgeVariant(risk.riskLevel)} size="xs">
                        {risk.riskScore}% Risk
                      </CompactBadge>
                      <span className="text-xs text-muted-foreground">
                        {risk.riskLevel.toUpperCase()}
                      </span>
                    </div>
                  </div>
                  {risk.estimatedDaysToMiss !== undefined && (
                    <div className="text-right">
                      <Clock className="h-4 w-4 inline text-muted-foreground" />
                      <div className="text-xs text-muted-foreground">
                        {Math.floor(risk.estimatedDaysToMiss)} days
                      </div>
                    </div>
                  )}
                </div>

                {/* Risk Factors */}
                <div className="space-y-1 mb-2">
                  {risk.riskFactors.slice(0, 3).map((factor: any, i: number) => (
                    <div key={i} className="flex items-start gap-2 text-xs">
                      <AlertTriangle className="h-3 w-3 mt-0.5 text-muted-foreground" />
                      <span className="text-muted-foreground">{factor.description}</span>
                    </div>
                  ))}
                </div>

                {/* Recommendation */}
                <div className="pt-2 border-t">
                  <div className="text-xs font-medium mb-1">Recommendation:</div>
                  <div className="text-xs text-muted-foreground">{risk.recommendation}</div>
                </div>
              </div>
            ))}

            {deadlineRisks.length > 5 && (
              <div className="text-xs text-muted-foreground text-center pt-2">
                ...and {deadlineRisks.length - 5} more at-risk matters
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Client Churn Predictions */}
      {churnRisks.length > 0 && (
        <Card className="legal-panel legal-panel--static border-0 shadow-none">
          <CardHeader className="pb-3">
            <CardTitle className="legal-panel-title flex items-center gap-2">
              <Users className="h-5 w-5 text-orange-500" />
              Client Churn Risk
              <CompactBadge variant="warning" size="xs">
                {churnRisks.length}
              </CompactBadge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {churnRisks.slice(0, 5).map((risk: any) => (
              <div
                key={risk.clientId}
                className={`p-2 rounded-lg border ${getRiskColor(risk.churnLevel)}`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <div className="font-medium text-sm mb-1">{risk.clientName}</div>
                    <div className="flex items-center gap-2">
                      <CompactBadge variant={getRiskBadgeVariant(risk.churnLevel)} size="xs">
                        {risk.churnRisk}% Churn Risk
                      </CompactBadge>
                      <span className="text-xs text-muted-foreground">
                        {risk.daysSinceLastContact} days since contact
                      </span>
                    </div>
                  </div>
                  {risk.estimatedRevenueLoss > 0 && (
                    <div className="text-right">
                      <DollarSign className="h-4 w-4 inline text-muted-foreground" />
                      <div className="text-xs font-medium text-red-600">
                        ${risk.estimatedRevenueLoss.toLocaleString()}
                      </div>
                      <div className="text-xs text-muted-foreground">at risk</div>
                    </div>
                  )}
                </div>

                {/* Indicators */}
                {risk.indicators.length > 0 && (
                  <div className="space-y-1 mb-2">
                    {risk.indicators.slice(0, 2).map((indicator: string, i: number) => (
                      <div key={i} className="flex items-start gap-2 text-xs">
                        <AlertTriangle className="h-3 w-3 mt-0.5 text-muted-foreground" />
                        <span className="text-muted-foreground">{indicator}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Suggested Actions */}
                {risk.suggestedActions.length > 0 && (
                  <div className="pt-2 border-t">
                    <div className="text-xs font-medium mb-1">Suggested Actions:</div>
                    <div className="text-xs text-muted-foreground">
                      → {risk.suggestedActions[0]}
                    </div>
                  </div>
                )}
              </div>
            ))}

            {churnRisks.length > 5 && (
              <div className="text-xs text-muted-foreground text-center pt-2">
                ...and {churnRisks.length - 5} more at-risk clients
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* No Predictions State */}
      {deadlineRisks.length === 0 && churnRisks.length === 0 && (
        <Card>
          <CardContent className="p-2 text-center">
            <TrendingUp className="h-12 w-12 mx-auto mb-3 text-green-500 opacity-50" />
            <h3 className="font-semibold mb-1">All Clear! ??</h3>
            <p className="text-sm text-muted-foreground">
              No high-risk predictions detected. Your practice is running smoothly.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
