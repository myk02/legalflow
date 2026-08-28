import { lazy, Suspense, useCallback, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Search, ChevronRight, ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import {
  DEFAULT_SETTINGS_SECTION,
  SETTINGS_NAV_GROUPS,
  findNavItem,
  isSettingsSectionId,
  type SettingsSectionId,
} from "./config";

const FirmProfileSection = lazy(() =>
  import("./components/FirmProfileSection").then((m) => ({ default: m.FirmProfileSection }))
);
const BillingSettingsSection = lazy(() =>
  import("./components/BillingSettingsSection").then((m) => ({ default: m.BillingSettingsSection }))
);
const NotificationSettingsSection = lazy(() =>
  import("./components/NotificationSettingsSection").then((m) => ({ default: m.NotificationSettingsSection }))
);
const AppearanceSection = lazy(() =>
  import("./components/AppearanceSection").then((m) => ({ default: m.AppearanceSection }))
);
const AccountSection = lazy(() =>
  import("./components/AccountSection").then((m) => ({ default: m.AccountSection }))
);
const TeamSection = lazy(() =>
  import("./components/TeamSection").then((m) => ({ default: m.TeamSection }))
);
const IntegrationsSection = lazy(() =>
  import("./components/IntegrationsSection").then((m) => ({ default: m.IntegrationsSection }))
);
const DataManagementSection = lazy(() =>
  import("./components/DataManagementSection").then((m) => ({ default: m.DataManagementSection }))
);
const SubscriptionSettingsSection = lazy(() =>
  import("./components/SubscriptionSettingsSection").then((m) => ({ default: m.SubscriptionSettingsSection }))
);

const SettingsPage = () => {
  const navigate = useNavigate();
  const { section: pathSection } = useParams<{ section?: string }>();
  const [searchQuery, setSearchQuery] = useState("");

  const activeSection: SettingsSectionId =
    pathSection && isSettingsSectionId(pathSection)
      ? pathSection
      : DEFAULT_SETTINGS_SECTION;

  const setActiveSection = useCallback(
    (id: SettingsSectionId) => navigate(`/settings/${id}`, { replace: true }),
    [navigate]
  );

  const goBack = useCallback(() => {
    navigate("/settings", { replace: true });
  }, [navigate]);

  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return SETTINGS_NAV_GROUPS;
    return SETTINGS_NAV_GROUPS.map((group) => ({
      ...group,
      items: group.items.filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.keywords?.some((k) => k.includes(q))
      ),
    })).filter((group) => group.items.length > 0);
  }, [searchQuery]);

  const activeItem = findNavItem(activeSection);
  const isDetailView = !!pathSection && isSettingsSectionId(pathSection);

  const renderSection = () => {
    switch (activeSection) {
      case "firm": return <FirmProfileSection />;
      case "billing": return <BillingSettingsSection />;
      case "subscription": return <SubscriptionSettingsSection />;
      case "notifications": return <NotificationSettingsSection />;
      case "appearance": return <AppearanceSection />;
      case "account": return <AccountSection />;
      case "team": return <TeamSection />;
      case "integrations": return <IntegrationsSection />;
      case "data": return <DataManagementSection />;
      default: return null;
    }
  };

  return (
    <div className="space-y-2">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          {isDetailView && (
            <Button variant="ghost" size="icon" onClick={goBack} aria-label="Back to settings overview">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          )}
          <div>
            <h1 className="text-2xl font-bold">{isDetailView ? activeItem?.label : "Settings"}</h1>
            {!isDetailView && (
              <p className="text-muted-foreground text-sm">Manage your firm and account preferences</p>
            )}
          </div>
        </div>
        {!isDetailView && (
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search settings..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8"
            />
          </div>
        )}
      </div>

      {isDetailView ? (
        // Sections bring their own header + panels — no extra card wrapper.
        <Suspense
          fallback={
            <div className="flex items-center justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          }
        >
          {renderSection()}
        </Suspense>
      ) : (
        // Overview: grouped cards in a responsive grid.
        <div className="space-y-2">
          {filteredGroups.map((group) => (
            <section key={group.id} aria-label={group.label}>
              <h2 className="mb-2 px-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {group.label}
              </h2>
              <div className="grid gap-2 md:grid-cols-2">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setActiveSection(item.id)}
                      className="group flex w-full items-center justify-between gap-2 rounded-lg border p-2 text-left transition-colors hover:bg-muted/50"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                          <Icon className="h-5 w-5 text-primary" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{item.label}</p>
                          <p className="truncate text-xs text-muted-foreground">{item.description}</p>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
          {filteredGroups.length === 0 && (
            <Card>
              <CardContent className="py-4 text-center">
                <p className="text-sm font-medium">No matching settings</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Try “billing”, “theme”, or “export”.
                </p>
                <Button variant="outline" size="sm" className="mt-3" onClick={() => setSearchQuery("")}>
                  Clear search
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
};

export default SettingsPage;
