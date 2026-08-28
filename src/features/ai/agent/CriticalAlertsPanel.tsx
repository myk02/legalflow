import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CompactBadge } from "@/components/compact";
import { AlertTriangle, Clock, Users, Calendar, DollarSign, Briefcase, FileText, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

interface CriticalAlertsPanelProps {
  data: any;
}

export function CriticalAlertsPanel({ data }: CriticalAlertsPanelProps) {
  const alerts = data.criticalAlerts || [];

  const getAlertIcon = (type: string) => {
    switch (type) {
      case "invoice": return <DollarSign className="h-4 w-4" />;
      case "deadline": return <Clock className="h-4 w-4" />;
      case "task": return <AlertCircle className="h-4 w-4" />;
      case "lead": return <Users className="h-4 w-4" />;
      case "court": return <Calendar className="h-4 w-4" />;
      case "appointment": return <Calendar className="h-4 w-4" />;
      case "client": return <Users className="h-4 w-4" />;
      case "matter": return <Briefcase className="h-4 w-4" />;
      case "billing": return <DollarSign className="h-4 w-4" />;
      default: return <AlertTriangle className="h-4 w-4" />;
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "critical": return "border-red-500 bg-red-50 dark:bg-red-950 dark:border-red-800";
      case "high": return "border-orange-500 bg-orange-50 dark:bg-orange-950 dark:border-orange-800";
      case "medium": return "border-yellow-500 bg-yellow-50 dark:bg-yellow-950 dark:border-yellow-800";
      case "low": return "border-blue-500 bg-blue-50 dark:bg-blue-950 dark:border-blue-800";
      default: return "border-red-500 bg-red-50 dark:bg-red-950 dark:border-red-800";
    }
  };

  const getSeverityTextColor = (severity: string) => {
    switch (severity) {
      case "critical": return "text-red-600 dark:text-red-400";
      case "high": return "text-orange-600 dark:text-orange-400";
      case "medium": return "text-yellow-600 dark:text-yellow-400";
      case "low": return "text-blue-600 dark:text-blue-400";
      default: return "text-red-600 dark:text-red-400";
    }
  };

  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <CardTitle className="section-title-compact flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-red-500" />
          Critical Alerts
          {alerts.length > 0 && (
            <CompactBadge variant="danger" size="xs">
              {alerts.length}
            </CompactBadge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {alerts.length === 0 ? (
          <div className="text-center py-4 text-muted-foreground">
            <AlertTriangle className="h-8 w-8 mx-auto mb-2 opacity-30" />
            <p className="text-sm">No critical alerts</p>
            <p className="text-xs">Everything is running smoothly!</p>
          </div>
        ) : (
          <div className="space-y-2">
            {alerts.map((alert: any, i: number) => (
              <div
                key={i}
                className={`p-2 rounded-lg border ${getSeverityColor(alert.severity)}`}
              >
                <div className="flex items-start gap-2">
                  <div className={`${getSeverityTextColor(alert.severity)} mt-0.5`}>
                    {getAlertIcon(alert.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="font-medium text-sm">{alert.title}</div>
                      {alert.severity && (
                        <CompactBadge 
                          variant={
                            alert.severity === "critical" ? "danger" :
                            alert.severity === "high" ? "danger" :
                            alert.severity === "medium" ? "warning" : "default"
                          } 
                          size="xs"
                        >
                          {alert.severity.toUpperCase()}
                        </CompactBadge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mb-2">
                      {alert.description}
                    </p>
                    {alert.actionLink && (
                      <Button
                        variant="outline"
                        size="sm"
                        asChild
                        className="btn-compact h-7 text-xs"
                      >
                        <Link to={alert.actionLink}>
                          {alert.actionLabel || "Take Action"}
                        </Link>
                      </Button>
                    )}
                  </div>
                  {alert.count && (
                    <CompactBadge 
                      variant={
                        alert.severity === "critical" || alert.severity === "high" ? "danger" : "warning"
                      } 
                      size="xs"
                    >
                      {alert.count}
                    </CompactBadge>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
