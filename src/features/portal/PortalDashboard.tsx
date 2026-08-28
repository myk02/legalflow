import { useMemo } from "react";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Id } from "@convex/_generated/dataModel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Briefcase,
  Banknote,
  Calendar,
  MessageSquare,
  Upload,
  Bell,
  Clock,
  FolderOpen,
} from "lucide-react";
import { format } from "date-fns";
import LoadingSpinner from "@/components/LoadingSpinner";

interface PortalDashboardProps {
  clientId: Id<"clients">;
  onNavigate?: (tab: string) => void;
}

/** Fallback stage estimate when a matter has no tracked tasks yet. */
const STATUS_STAGE: Record<string, number> = {
  intake: 20,
  awaiting_client: 35,
  active: 55,
  review: 75,
  onhold: 45,
  closed: 100,
};

function MatterProgress({
  clientId,
  matterId,
  status,
}: {
  clientId: Id<"clients">;
  matterId: Id<"matters">;
  status?: string;
}) {
  const tasks = useQuery(api.portalEnhanced.getMatterTasks, { clientId, matterId });

  const progress = useMemo(() => {
    if (status === "closed") return 100;
    if (tasks === undefined) return STATUS_STAGE[status ?? ""] ?? 40;
    if (tasks.length === 0) return STATUS_STAGE[status ?? ""] ?? 40;
    const completed = tasks.filter((t) => t.status === "completed").length;
    // Weighted so an in-flight matter with no completions still shows motion.
    return Math.min(95, Math.round((completed / tasks.length) * 100));
  }, [tasks, status]);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <span style={{ color: "var(--color-text-secondary)" }}>
          {tasks && tasks.length > 0
            ? `${tasks.filter((t) => t.status === "completed").length} of ${tasks.length} milestones complete`
            : "Stage"}
        </span>
        <span className="font-medium">{progress}%</span>
      </div>
      <Progress value={progress} />
    </div>
  );
}

export default function PortalDashboard({ clientId, onNavigate }: PortalDashboardProps) {
  const portalData = useQuery(api.portalEnhanced.getEnhancedPortalData, { clientId });

  if (!portalData) {
    return <LoadingSpinner />;
  }

  const {
    client,
    matters,
    invoices,
    appointments,
    messageThreads,
    caseUpdates,
    unreadMessages,
  } = portalData;

  const activeMatters = matters.filter((m) => m.status !== "closed").length;
  const upcomingAppointments = appointments.filter((a) => a.start > Date.now()).length;
  const outstandingBalance = invoices
    .filter((inv) => inv.status === "sent" || inv.status === "overdue" || inv.status === "partially_paid")
    .reduce((sum, inv) => sum + inv.total, 0);

  const recentUpdates = [
    ...caseUpdates.map((u) => ({
      type: "update" as const,
      title: "Case Update",
      description: u.description,
      date: u.updatedAt,
      icon: Bell,
    })),
    ...messageThreads.slice(0, 3).map((t) => ({
      type: "message" as const,
      title: `New Message — ${t.subject}`,
      description: t.lastMessagePreview,
      date: t.lastMessageAt,
      icon: MessageSquare,
    })),
  ]
    .sort((a, b) => b.date - a.date)
    .slice(0, 5);

  const stats = [
    { label: "Active cases", value: String(activeMatters), icon: Briefcase },
    { label: "Unread messages", value: String(unreadMessages), icon: MessageSquare },
    { label: "Upcoming", value: String(upcomingAppointments), icon: Calendar },
    {
      label: "Outstanding",
      value: `KES ${outstandingBalance.toLocaleString()}`,
      icon: Banknote,
    },
  ];

  const quickActions = [
    { icon: MessageSquare, label: "Message attorney", tab: "messages" },
    { icon: Upload, label: "Upload document", tab: "documents" },
    { icon: Calendar, label: "Schedule meeting", tab: "appointments" },
    { icon: FolderOpen, label: "My cases", tab: "cases" },
  ];

  return (
    <div className="legal-page space-y-2">
      <div className="legal-portal-hero">
        <h1 className="legal-portal-hero-title">Welcome back, {client.name}</h1>
        <p>Here&apos;s what&apos;s happening with your cases</p>
      </div>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon }) => (
          <article key={label} className="legal-stat-card">
            <div className="flex items-center gap-2 mb-1">
              <Icon className="h-4 w-4" style={{ color: "var(--color-accent)" }} />
              <p className="legal-stat-label mb-0">{label}</p>
            </div>
            <p className="legal-stat-value text-xl">{value}</p>
          </article>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-2">
        <Card className="legal-panel legal-panel--static border-0 shadow-none lg:col-span-2">
          <CardHeader>
            <CardTitle className="legal-panel-title flex items-center gap-2 text-base">
              <Briefcase className="h-5 w-5" style={{ color: "var(--color-accent)" }} />
              Your cases
            </CardTitle>
          </CardHeader>
          <CardContent>
            {matters.length === 0 ? (
              <p className="legal-empty py-4">No active cases</p>
            ) : (
              <div className="space-y-2">
                {matters.slice(0, 3).map((matter) => {
                  return (
                    <div
                      key={matter._id}
                      className="rounded-lg border p-2"
                      style={{ borderColor: "var(--color-border)" }}
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h4 className="font-semibold" style={{ color: "var(--color-text-primary)" }}>
                            {matter.title}
                          </h4>
                          {matter.caseNumber && (
                            <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
                              {matter.caseNumber}
                            </p>
                          )}
                        </div>
                        <Badge variant="secondary" className="capitalize">
                          {matter.status?.replace(/[_-]/g, " ")}
                        </Badge>
                      </div>
                      <MatterProgress
                        clientId={clientId}
                        matterId={matter._id}
                        status={matter.status}
                      />
                      {matter.nextDeadline && (
                        <div className="mt-3 flex items-center gap-2 text-sm" style={{ color: "var(--color-text-secondary)" }}>
                          <Clock className="h-4 w-4" />
                          <span>Next event: {format(matter.nextDeadline, "MMM d, yyyy")}</span>
                        </div>
                      )}
                      <div className="mt-3 flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="legal-btn-outline"
                          onClick={() => onNavigate?.("cases")}
                        >
                          View details
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onNavigate?.("messages")}
                        >
                          <MessageSquare className="h-4 w-4 mr-2" />
                          Message
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="legal-panel legal-panel--static border-0 shadow-none">
          <CardHeader>
            <CardTitle className="legal-panel-title flex items-center gap-2 text-base">
              <Bell className="h-5 w-5" style={{ color: "var(--color-accent)" }} />
              Recent updates
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recentUpdates.length === 0 ? (
              <p className="legal-empty py-4">No recent updates</p>
            ) : (
              <div className="space-y-2">
                {recentUpdates.map((update, idx) => {
                  const Icon = update.icon;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => onNavigate?.(update.type === "message" ? "messages" : "cases")}
                      className="flex gap-2 w-full text-left rounded-lg p-1 hover:bg-muted/50 transition-colors cursor-pointer"
                    >
                      <div className="legal-stat-icon h-8 w-8 shrink-0">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">{update.title}</p>
                        <p className="text-sm line-clamp-2" style={{ color: "var(--color-text-secondary)" }}>
                          {update.description}
                        </p>
                        <p className="text-xs mt-1" style={{ color: "var(--color-text-secondary)" }}>
                          {format(update.date, "MMM d, h:mm a")}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="legal-panel legal-panel--static border-0 shadow-none">
        <CardHeader>
          <CardTitle className="legal-panel-title text-base">Quick actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {quickActions.map(({ icon: Icon, label, tab }) => (
              <Button
                key={label}
                variant="outline"
                className="legal-btn-outline h-auto py-5 flex-col gap-2"
                onClick={() => onNavigate?.(tab)}
              >
                <Icon className="h-6 w-6" style={{ color: "var(--color-accent)" }} />
                <span className="text-xs font-medium">{label}</span>
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
