import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Clock, Briefcase, Users, FileText, CheckSquare } from "lucide-react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { formatDistanceToNow } from "date-fns";

const entityIcons = {
  matter: Briefcase,
  client: Users,
  document: FileText,
  task: CheckSquare,
};

const entityRoutes = {
  matter: "/matters",
  client: "/clients",
  document: "/documents",
  task: "/matters",
};

export function RecentItemsPanel() {
  const recentItems = useQuery(api.recentItems.list, { limit: 10 });

  if (!recentItems || recentItems.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-sm flex items-center gap-2">
            <Clock className="h-4 w-4" />
            Recent Items
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            No recent items yet. Items you view will appear here.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm flex items-center gap-2">
          <Clock className="h-4 w-4" />
          Recent Items
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <ScrollArea className="h-[300px]">
          <div className="space-y-1 p-2 pt-0">
            {recentItems.map((item) => {
              const Icon = entityIcons[item.entityType as keyof typeof entityIcons] || FileText;
              const route = entityRoutes[item.entityType as keyof typeof entityRoutes] || "/";
              const fullRoute = `${route}/${item.entityId}`;

              return (
                <Link
                  key={item._id}
                  to={fullRoute}
                  className="flex items-start gap-2 p-2 rounded-md hover:bg-accent transition-colors group"
                >
                  <Icon className="h-4 w-4 mt-0.5 text-muted-foreground group-hover:text-foreground transition-colors" />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm truncate group-hover:text-foreground">
                      {item.entityTitle}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {formatDistanceToNow(item.viewedAt, { addSuffix: true })}
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground capitalize">
                    {item.entityType}
                  </span>
                </Link>
              );
            })}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
