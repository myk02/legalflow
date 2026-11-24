import { Link } from "react-router-dom";
import { useUser } from "@clerk/clerk-react";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import type { Doc } from "@convex/_generated/dataModel";
import { AccountMenu } from "@/components/AccountMenu";
import { Badge } from "@/components/ui/badge";
import {
  Briefcase,
  Users,
  FileText,
  Scale,
  ChevronLeft,
  Star,
  Clock,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import ThemeToggle from "../ThemeToggle";

export interface NavItem {
  path: string;
  label: string;
  icon: LucideIcon;
  description?: string;
  color: string;
}

export interface NavSections {
  main: NavItem[];
  secondary: NavItem[];
  settings: NavItem[];
}

interface UserPrefs {
  sidebarCollapsed?: boolean;
  favorites?: Doc<"userPreferences">["favorites"];
  recentItems?: Doc<"userPreferences">["recentItems"];
}

export interface SidebarProps {
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  navSections: NavSections;
  userPrefs: UserPrefs | null | undefined;
  onRemoveFavorite: (itemType: string, itemId: string) => void;
  isPortalUser: boolean;
  pathname: string;
}

// Get icon for item type
const getItemIcon = (itemType: string) => {
  switch (itemType) {
    case "matter": return Briefcase;
    case "client": return Users;
    case "document": return FileText;
    default: return FileText;
  }
};

// Get route for item
const getItemRoute = (itemType: string, itemId: string) => {
  switch (itemType) {
    case "matter": return `/matters/${itemId}`;
    case "client": return `/clients/${itemId}`;
    case "document": return `/documents`;
    default: return "/";
  }
};

export const Sidebar = ({
  sidebarCollapsed,
  onToggleSidebar,
  navSections,
  userPrefs,
  onRemoveFavorite,
  isPortalUser,
  pathname,
}: SidebarProps) => {
  const { user } = useUser();
  const settings = useQuery(api.settings.get);
  const leads = useQuery(api.intake.listLeads, {});
  const newLeadsCount = leads?.filter((l) => l.status === "new").length ?? 0;
  const displayName = user?.fullName ?? user?.firstName ?? "Account";
  const role =
    (user?.publicMetadata?.role as string | undefined) ?? "Managing Partner";
  const firmName = settings?.firmName;

  // Schema marks entry fields optional; skip incomplete entries so we never
  // render "/matters/undefined" links or duplicate "undefined-undefined" keys.
  const favorites = (userPrefs?.favorites ?? []).filter(
    (favorite): favorite is Doc<"userPreferences">["favorites"][number] & {
      itemType: string;
      itemId: string;
      itemTitle: string;
    } => Boolean(favorite.itemType && favorite.itemId && favorite.itemTitle)
  );
  const recentItems = (userPrefs?.recentItems ?? []).filter(
    (item): item is Doc<"userPreferences">["recentItems"][number] & {
      itemType: string;
      itemId: string;
      itemTitle: string;
    } => Boolean(item.itemType && item.itemId && item.itemTitle)
  );

  const isActiveRoute = (path: string) => {
    if (path === "/") return pathname === "/";
    return pathname.startsWith(path);
  };

  const renderNavSection = (items: NavItem[], showDescription = true) => (
    <>
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = isActiveRoute(item.path);
        const showBadge = item.path === "/intake" && newLeadsCount > 0;

        return (
          <TooltipProvider key={item.path} delayDuration={0}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Link
                  to={item.path}
                  aria-current={isActive ? "page" : undefined}
                  className={`legal-sidebar-nav-link group relative ${
                    isActive ? "legal-sidebar-nav-link--active" : ""
                  }`}
                >
                  <Icon className="h-5 w-5 legal-sidebar-nav-icon" />
                  {!sidebarCollapsed && (
                    <div className="flex-1 min-w-0">
                      <div className="truncate">{item.label}</div>
                      {showDescription && item.description && (
                        <div className="text-xs truncate" style={{ color: 'var(--color-sidebar-text)' }}>{item.description}</div>
                      )}
                    </div>
                  )}
                  {showBadge && (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1.5 text-[10px] font-medium text-destructive-foreground">
                      {newLeadsCount}
                    </span>
                  )}
                </Link>
              </TooltipTrigger>
              {sidebarCollapsed && (
                <TooltipContent side="right" className="font-medium">
                  <p>{item.label}</p>
                  {item.description && <p className="text-xs text-muted-foreground">{item.description}</p>}
                </TooltipContent>
              )}
            </Tooltip>
          </TooltipProvider>
        );
      })}
    </>
  );

  return (
    <aside
      className={`legal-sidebar flex flex-col fixed left-0 top-0 h-screen transition-all duration-300 ease-in-out z-40 ${
        sidebarCollapsed ? "legal-sidebar--collapsed" : ""
      }`}
    >
      {/* Logo */}
      <div className="h-16 flex items-center justify-between px-4 border-b" style={{ borderColor: 'hsl(var(--border))' }}>
        <Link to="/" className="flex items-center gap-2 overflow-hidden">
          <div className="h-9 w-9 rounded-lg flex items-center justify-center flex-shrink-0 shadow-sm" style={{ backgroundColor: 'hsl(var(--foreground))' }}>
            <Scale className="h-5 w-5" style={{ color: 'hsl(var(--background))' }} />
          </div>
          {!sidebarCollapsed && (
            <div className="min-w-0">
              <span className="legal-sidebar-logo">LegalFlow</span>
              {firmName && (
                <p className="text-xs truncate" style={{ color: 'var(--color-sidebar-text)' }}>{firmName}</p>
              )}
            </div>
          )}
        </Link>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 hover:bg-accent/10"
          style={{ color: 'var(--color-sidebar-text)' }}
          onClick={onToggleSidebar}
          aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <ChevronLeft
            className={`h-4 w-4 transition-transform duration-300 ${
              sidebarCollapsed ? "rotate-180" : ""
            }`}
          />
        </Button>
      </div>

      {/* Navigation */}
      <ScrollArea className="flex-1 px-3 py-4" style={{ backgroundColor: 'hsl(var(--sidebar-background))' }}>
        <div className="space-y-6">
          {/* Main Navigation */}
          <div className="space-y-1">
            {!sidebarCollapsed && (
              <h3 className="px-3 mb-2 text-xs font-semibold uppercase tracking-wider" style={{ color: 'hsl(var(--muted-foreground))' }}>
                Main
              </h3>
            )}
            {renderNavSection(navSections.main)}
          </div>

          {/* Favorites Section */}
          {!isPortalUser && favorites.length > 0 && (
            <>
              <Separator style={{ borderColor: 'hsl(var(--border))' }} />
              <div className="space-y-1">
                {!sidebarCollapsed && (
                  <div className="flex items-center gap-2 px-3 mb-2">
                    <Star className="h-3.5 w-3.5 text-yellow-500" />
                    <h3 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'hsl(var(--muted-foreground))' }}>
                      Favorites
                    </h3>
                  </div>
                )}
                {favorites.slice(0, 5).map((favorite) => {
                  const Icon = getItemIcon(favorite.itemType);
                  const route = getItemRoute(favorite.itemType, favorite.itemId);
                  const isActive = pathname === route;

                  return (
                    <TooltipProvider key={`${favorite.itemType}-${favorite.itemId}`} delayDuration={0}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <div className="group relative">
                            <Link
                              to={route}
                              className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all"
                              style={{
                                color: isActive ? 'hsl(var(--sidebar-foreground))' : 'var(--color-sidebar-text)',
                                backgroundColor: isActive ? 'hsl(var(--sidebar-accent))' : 'transparent',
                              }}
                            >
                              <Icon className="h-4 w-4 flex-shrink-0" />
                              {!sidebarCollapsed && (
                                <span className="flex-1 truncate text-xs">{favorite.itemTitle}</span>
                              )}
                            </Link>
                            {!sidebarCollapsed && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6 absolute right-1 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity"
                                onClick={(e) => {
                                  e.preventDefault();
                                  onRemoveFavorite(favorite.itemType, favorite.itemId);
                                }}
                              >
                                <X className="h-3 w-3" />
                              </Button>
                            )}
                          </div>
                        </TooltipTrigger>
                        {sidebarCollapsed && (
                          <TooltipContent side="right">
                            <p className="text-xs">{favorite.itemTitle}</p>
                          </TooltipContent>
                        )}
                      </Tooltip>
                    </TooltipProvider>
                  );
                })}
              </div>
            </>
          )}

          {/* Recent Items Section */}
          {!isPortalUser && recentItems.length > 0 && (
            <>
              <Separator style={{ borderColor: 'hsl(var(--border))' }} />
              <div className="space-y-1">
                {!sidebarCollapsed && (
                  <div className="flex items-center gap-2 px-3 mb-2">
                    <Clock className="h-3.5 w-3.5 text-blue-500" />
                    <h3 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'hsl(var(--muted-foreground))' }}>
                      Recent
                    </h3>
                  </div>
                )}
                {recentItems.slice(0, 5).map((item) => {
                  const Icon = getItemIcon(item.itemType);
                  const route = getItemRoute(item.itemType, item.itemId);
                  const isActive = pathname === route;

                  return (
                    <TooltipProvider key={`${item.itemType}-${item.itemId}`} delayDuration={0}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Link
                            to={route}
                            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all"
                            style={{
                              color: isActive ? 'hsl(var(--sidebar-foreground))' : 'var(--color-sidebar-text)',
                              backgroundColor: isActive ? 'hsl(var(--sidebar-accent))' : 'transparent',
                            }}
                          >
                            <Icon className="h-4 w-4 flex-shrink-0" />
                            {!sidebarCollapsed && (
                              <span className="flex-1 truncate text-xs">{item.itemTitle}</span>
                            )}
                          </Link>
                        </TooltipTrigger>
                        {sidebarCollapsed && (
                          <TooltipContent side="right">
                            <p className="text-xs">{item.itemTitle}</p>
                          </TooltipContent>
                        )}
                      </Tooltip>
                    </TooltipProvider>
                  );
                })}
              </div>
            </>
          )}

          {/* Secondary Navigation */}
          {!isPortalUser && navSections.secondary.length > 0 && (
            <>
              <Separator style={{ borderColor: 'hsl(var(--border))' }} />
              <div className="space-y-1">
                {!sidebarCollapsed && (
                  <h3 className="px-3 mb-2 text-xs font-semibold uppercase tracking-wider" style={{ color: 'hsl(var(--muted-foreground))' }}>
                    More
                  </h3>
                )}
                {renderNavSection(navSections.secondary, false)}
              </div>
            </>
          )}

          {/* Settings */}
          {!isPortalUser && (
            <>
              <Separator style={{ borderColor: 'hsl(var(--border))' }} />
              <div className="space-y-1">
                {renderNavSection(navSections.settings, false)}
              </div>
            </>
          )}
        </div>
      </ScrollArea>

      {/* User Section */}
      <div className="p-2 border-t" style={{ borderColor: 'hsl(var(--border))', backgroundColor: 'hsl(var(--sidebar-background))' }}>
        <div
          className={`flex items-center ${
            sidebarCollapsed ? "justify-center" : "justify-between"
          } gap-2`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <AccountMenu avatarClassName="h-8 w-8 ring-2 ring-border" />
            {!sidebarCollapsed && (
              <div className="flex flex-col min-w-0">
                <span className="legal-sidebar-user-name truncate">{displayName}</span>
                <span className="legal-sidebar-user-role truncate">{role}</span>
              </div>
            )}
          </div>
          {!sidebarCollapsed && <ThemeToggle />}
        </div>
      </div>
    </aside>
  );
};
