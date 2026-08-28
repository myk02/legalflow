import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Star, Briefcase, Users, FileText, CheckSquare } from "lucide-react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";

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
  task: "/matters", // Tasks are typically viewed in matter context
};

export function FavoritesPanel() {
  const favorites = useQuery(api.favorites.listWithDetails);

  if (!favorites || favorites.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-sm flex items-center gap-2">
            <Star className="h-4 w-4 text-yellow-500" />
            Favorites
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            No favorites yet. Star items to quick access them here.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm flex items-center gap-2">
          <Star className="h-4 w-4 fill-yellow-500 text-yellow-500" />
          Favorites ({favorites.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <ScrollArea className="h-[300px]">
          <div className="space-y-1 p-2 pt-0">
            {favorites.map((fav) => {
              const Icon = entityIcons[fav.entityType as keyof typeof entityIcons] || FileText;
              const route = entityRoutes[fav.entityType as keyof typeof entityRoutes] || "/";
              const fullRoute = `${route}/${fav.entityId}`;

              return (
                <Link
                  key={fav._id}
                  to={fullRoute}
                  className="flex items-start gap-2 p-2 rounded-md hover:bg-accent transition-colors group"
                >
                  <Icon className="h-4 w-4 mt-0.5 text-muted-foreground group-hover:text-foreground transition-colors" />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm truncate group-hover:text-foreground">
                      {fav.title}
                    </div>
                    {fav.subtitle && (
                      <div className="text-xs text-muted-foreground truncate">
                        {fav.subtitle}
                      </div>
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground capitalize">
                    {fav.entityType}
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
