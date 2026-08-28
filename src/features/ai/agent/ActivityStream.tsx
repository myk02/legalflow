import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { useAuth } from "@clerk/clerk-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Activity, 
  FileText, 
  CheckSquare, 
  Mail, 
  TrendingUp, 
  Filter, 
  Search,
  Eye
} from "lucide-react";
import { CompactBadge } from "@/components/compact";

const activityIcons: Record<string, any> = {
  page_view: <Eye className="h-3 w-3" />,
  data_create: <FileText className="h-3 w-3" />,
  data_update: <CheckSquare className="h-3 w-3" />,
  data_delete: <Mail className="h-3 w-3" />,
  action: <TrendingUp className="h-3 w-3" />,
  search: <Search className="h-3 w-3" />,
  filter: <Filter className="h-3 w-3" />,
};

export function ActivityStream() {
  const { userId } = useAuth();
  
  // Real-time query - updates automatically!
  const activities = useQuery(
    api.activityLogs.getLiveActivityStream,
    userId ? {} : "skip"
  );

  const getRelativeTime = (timestamp: number) => {
    const now = Date.now();
    const diffMs = now - timestamp;
    const diffMins = Math.floor(diffMs / (1000 * 60));
    
    if (diffMins < 1) return "Just now";
    if (diffMins === 1) return "1 min ago";
    if (diffMins < 60) return `${diffMins} min ago`;
    
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours === 1) return "1 hour ago";
    return `${diffHours} hours ago`;
  };

  const formatActivityMessage = (activity: any) => {
    if (activity.entityName) {
      return `${activity.action}: ${activity.entityName}`;
    }
    return activity.action;
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="section-title-compact flex items-center gap-2">
            <Activity className="h-5 w-5 text-primary animate-pulse" />
            Live Activity Stream
          </CardTitle>
          <CompactBadge variant="success" size="xs">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse mr-1" />
            Live
          </CompactBadge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2 max-h-32 overflow-y-auto">
          {!activities || activities.length === 0 ? (
            <div className="text-center py-4 text-muted-foreground text-sm">
              No recent activity
            </div>
          ) : (
            activities.map((activity) => (
              <div
                key={activity._id}
                className="flex items-start gap-2 text-sm p-2 rounded hover:bg-accent/50 transition-colors"
              >
                <div className="text-muted-foreground mt-0.5">
                  {activityIcons[activity.activityType] || <Activity className="h-3 w-3" />}
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-foreground">{formatActivityMessage(activity)}</span>
                  <span className="text-xs text-muted-foreground ml-2">on {activity.page}</span>
                </div>
                <span className="text-xs text-muted-foreground whitespace-nowrap">
                  {getRelativeTime(activity.timestamp)}
                </span>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
