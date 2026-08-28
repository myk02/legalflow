import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Zap, ArrowRight, Users, DollarSign, Clock, CheckSquare } from "lucide-react";
import { Link } from "react-router-dom";

interface QuickActionsPanelProps {
  data: any;
}

export function QuickActionsPanel({ data }: QuickActionsPanelProps) {
  const recommendations = data.recommendations || [];

  const getActionIcon = (type: string) => {
    switch (type) {
      case "leads": return <Users className="h-4 w-4" />;
      case "billing": return <DollarSign className="h-4 w-4" />;
      case "time": return <Clock className="h-4 w-4" />;
      case "tasks": return <CheckSquare className="h-4 w-4" />;
      default: return <Zap className="h-4 w-4" />;
    }
  };

  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <CardTitle className="section-title-compact flex items-center gap-2">
          <Zap className="h-5 w-5 text-yellow-500" />
          Quick Actions
        </CardTitle>
      </CardHeader>
      <CardContent>
        {recommendations.length === 0 ? (
          <div className="text-center py-4 text-muted-foreground">
            <Zap className="h-8 w-8 mx-auto mb-2 opacity-30" />
            <p className="text-sm">No recommendations</p>
            <p className="text-xs">Keep up the great work!</p>
          </div>
        ) : (
          <div className="space-y-2">
            {recommendations.map((action: any, i: number) => (
              <div
                key={i}
                className="p-2 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
              >
                <div className="flex items-start gap-2">
                  <div className="text-primary mt-0.5">
                    {getActionIcon(action.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm mb-1">{action.title}</div>
                    <p className="text-xs text-muted-foreground mb-2">
                      {action.description}
                    </p>
                    {action.impact && (
                      <p className="text-xs text-green-600 dark:text-green-400 mb-2">
                        💡 {action.impact}
                      </p>
                    )}
                    {action.actionLink && (
                      <Button
                        variant="outline"
                        size="sm"
                        asChild
                        className="btn-compact h-7 text-xs w-full"
                      >
                        <Link to={action.actionLink}>
                          {action.actionLabel || "Take Action"}
                          <ArrowRight className="h-3 w-3 ml-1" />
                        </Link>
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
