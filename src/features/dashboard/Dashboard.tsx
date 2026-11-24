import { useEffect, useMemo } from "react";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { useUser } from "@clerk/clerk-react";
import { useMatters } from "@/hooks/useMatters";
import { useClients } from "@/hooks/useClients";
import { useInvoices } from "@/hooks/useBilling";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { format, startOfWeek, endOfWeek, addDays, startOfDay } from "date-fns";
import { Timer, Plus } from "lucide-react";
import { OverdueTasksAlert } from "@/features/dashboard/components/OverdueTasksAlert";
import { PracticeGuide } from "@/features/dashboard/components/PracticeGuide";
import { useTrialCountdown } from "@/hooks/useTrialCountdown";
import { getDisplayDaysRemainingFromParts } from "@/lib/trialTime";
import { FirmProfileCard } from "@/features/dashboard/components/FirmProfileCard";
import { DashboardSkeleton } from "@/components/ui/dashboard-skeleton";

type FeedTone = "gold" | "green" | "blue" | "red" | "gray";

interface FeedItem {
  id: string;
  title: string;
  meta: string;
  badge: string;
  tone: FeedTone;
  to: string;
}

const compactKES = (n: number) => {
  if (n >= 1_000_000) return `KES ${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}m`;
  if (n >= 1_000) return `KES ${Math.round(n / 1_000)}k`;
  return `KES ${n.toLocaleString()}`;
};

const initialsOf = (t: string) =>
  t.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("") || "·";

const isHearing = (type?: string, title?: string, flag?: boolean) =>
  flag === true || `${type ?? ""} ${title ?? ""}`.toLowerCase().includes("hearing");

export default function Dashboard() {
  const { user } = useUser();
  const navigate = useNavigate();
  const { matters, isLoading: mattersLoading } = useMatters();
  const { clients, isLoading: clientsLoading } = useClients();
  const { invoices, isLoading: invoicesLoading } = useInvoices();
  const leadRecords = useQuery(api.intake.listLeads, {});
  const appointments = useQuery(api.appointments.list);
  const signatures = useQuery(api.esignatures.list, {});
  const settings = useQuery(api.settings.get);
  const isLoading = mattersLoading || clientsLoading || invoicesLoading;

  const trialStatus = useQuery(api.trial.getTrialStatus, user?.id ? { clerkId: user.id } : "skip");
  const countdown = useTrialCountdown(trialStatus?.trialEndDate);

  useEffect(() => {
    if (settings === null) navigate("/onboarding", { replace: true });
  }, [settings, navigate]);

  const activeMatters = useMemo(() => matters.filter((m) => m.status !== "closed").length, [matters]);
  const unpaidInvoices = useMemo(() => invoices.filter((i) => i.status === "sent" || i.status === "overdue" || i.status === "partially_paid"), [invoices]);
  const outstandingAmount = unpaidInvoices.reduce((acc, i) => acc + i.total, 0);

  const hearingsThisWeek = useMemo(() => {
    const now = new Date();
    const weekStart = startOfWeek(now, { weekStartsOn: 1 });
    const weekEnd = endOfWeek(now, { weekStartsOn: 1 });
    return (appointments ?? []).filter((a) => {
      if (!isHearing(a.type ?? undefined, a.title ?? undefined, (a as { isHearing?: boolean }).isHearing)) return false;
      const d = new Date(a.start);
      return d >= weekStart && d <= weekEnd;
    }).length;
  }, [appointments]);

  const collections = useMemo(() => {
    const now = new Date();
    return Array.from({ length: 7 }, (_, idx) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (6 - idx), 1);
      const total = invoices
        .filter((i) => {
          if (i.status !== "paid") return false;
          const pd = new Date(i.paidDate ?? i.issueDate);
          return pd.getMonth() === d.getMonth() && pd.getFullYear() === d.getFullYear();
        })
        .reduce((acc, i) => acc + i.total, 0);
      return { label: format(d, "MMM"), total };
    });
  }, [invoices]);

  const maxCollection = Math.max(...collections.map((c) => c.total));
  const prevMonthTotal = collections[5]?.total ?? 0;
  const currMonthTotal = collections[6]?.total ?? 0;
  const collectionDelta = prevMonthTotal > 0 ? Math.round(((currMonthTotal - prevMonthTotal) / prevMonthTotal) * 100) : null;

  const feed = useMemo<FeedItem[]>(() => {
    const clientName = (clientId: string) => clients.find((c) => c._id === clientId)?.name ?? "Client";
    const items: FeedItem[] = [];
    const now = new Date();
    const horizon = addDays(now, 7);
    (appointments ?? [])
      .filter((a) => {
        const d = new Date(a.start);
        return d >= startOfDay(now) && d <= horizon;
      })
      .sort((a, b) => a.start - b.start)
      .slice(0, 4)
      .forEach((a) => {
        const d = new Date(a.start);
        const matterTitle = a.matterId ? matters.find((m) => m._id === a.matterId)?.title : undefined;
        items.push({
          id: `apt-${a._id}`,
          title: a.title || "Appointment",
          meta: [isHearing(a.type ?? undefined, a.title ?? undefined, (a as { isHearing?: boolean }).isHearing) ? "Hearing" : (a.type ?? "Meeting"), matterTitle, format(d, "h:mm a")].filter(Boolean).join(" · ") || format(d, "EEE"),
          badge: format(d, "EEE").toUpperCase(),
          tone: "gold",
          to: "/calendar",
        });
      });
    (leadRecords ?? []).filter((l) => l.status === "new").slice(0, 2).forEach((l) => {
      items.push({ id: `lead-${l._id}`, title: l.name || "New lead", meta: [l.practiceArea, l.source].filter(Boolean).join(" · ") || "Intake", badge: "NEW", tone: "gold", to: "/intake" });
    });
    (signatures ?? []).filter((s) => ["pending", "sent", "viewed"].includes(s.status)).slice(0, 3).forEach((s) => {
      items.push({ id: `sig-${s._id}`, title: s.documentName, meta: `Signature · ${s.recipientName}`, badge: "SENT", tone: "blue", to: "/esignatures" });
    });
    [...invoices].sort((a, b) => (b.issueDate ?? 0) - (a.issueDate ?? 0)).slice(0, 4).forEach((inv) => {
      const badgeMap: Record<string, { badge: string; tone: FeedTone }> = {
        paid: { badge: "PAID", tone: "green" },
        overdue: { badge: "OVERDUE", tone: "red" },
        sent: { badge: "DUE", tone: "gold" },
        partially_paid: { badge: "PARTIAL", tone: "gold" },
        draft: { badge: "DRAFT", tone: "gray" },
      };
      const b = badgeMap[inv.status ?? "draft"] ?? badgeMap.draft;
      items.push({ id: `inv-${inv._id}`, title: inv.invoiceNumber ? `Invoice ${inv.invoiceNumber}` : "Invoice", meta: `${clientName(inv.clientId)} · ${compactKES(inv.total)}`, badge: b.badge, tone: b.tone, to: "/billing?tab=invoices" });
    });
    return items.slice(0, 8);
  }, [appointments, leadRecords, signatures, invoices, clients, matters]);

  if (isLoading || settings === undefined || settings === null) return <DashboardSkeleton />;

  const isTrialActive = trialStatus?.isTrialActive === true && !trialStatus?.hasActiveSubscription;
  const firstName = user?.firstName || (user?.fullName ? user.fullName.split(" ")[0] : undefined) || "there";
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };

  return (
    <div className="space-y-4">
      {isTrialActive && !trialStatus?.hasActiveSubscription && (
        <Card className="border-amber-200 bg-amber-50/60 dark:border-amber-900/40 dark:bg-amber-950/20">
          <CardContent className="flex items-center justify-between gap-3 p-3">
            <div className="flex items-center gap-2">
              <Timer className="h-4 w-4 text-amber-600" />
              <p className="text-sm">
                <span className="font-medium">Trial active</span>
                <span className="ml-2 text-zinc-600 dark:text-zinc-400">
                  {getDisplayDaysRemainingFromParts(countdown)} day{getDisplayDaysRemainingFromParts(countdown) === 1 ? "" : "s"} remaining
                </span>
              </p>
            </div>
            <Button size="sm" className="bg-zinc-900 text-white hover:bg-black dark:bg-white dark:text-zinc-900" asChild>
              <Link to="/subscribe">Upgrade</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {trialStatus?.inGracePeriod && !trialStatus?.hasActiveSubscription && (
        <Card className="border-amber-200 bg-amber-50/60 dark:border-amber-900/40 dark:bg-amber-950/20">
          <CardContent className="flex items-center justify-between gap-3 p-3">
            <div className="flex items-center gap-2">
              <Timer className="h-4 w-4 text-amber-600" />
              <p className="text-sm">
                <span className="font-medium">Grace period</span>
                <span className="ml-2 text-zinc-600 dark:text-zinc-400">Subscribe to keep full access. Data preserved.</span>
              </p>
            </div>
            <Button size="sm" className="bg-zinc-900 text-white hover:bg-black dark:bg-white dark:text-zinc-900" asChild>
              <Link to="/subscribe">Subscribe</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      <OverdueTasksAlert />

      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="font-serif text-2xl font-semibold tracking-tight">
          {getGreeting()}, <span className="font-normal italic text-zinc-600 dark:text-zinc-400">{firstName}</span>
        </h1>
        <div className="flex gap-2">
          <Button size="sm" className="bg-zinc-900 hover:bg-black dark:bg-white dark:text-zinc-900" asChild>
            <Link to="/clients/new">
              <Plus className="mr-1.5 h-4 w-4" /> New Client
            </Link>
          </Button>
          <Button size="sm" variant="outline" asChild>
            <Link to="/matters/new">
              <Plus className="mr-1.5 h-4 w-4" /> New Matter
            </Link>
          </Button>
        </div>
      </header>

      <section className="lf-stats">
        <Link to="/matters" className="lf-stat">
          <span className="lf-stat-label">Active Matters</span>
          <span className="lf-stat-value">{activeMatters}</span>
        </Link>
        <Link to="/billing?tab=invoices" className="lf-stat">
          <span className="lf-stat-label">Unpaid</span>
          <span className="lf-stat-value">{compactKES(outstandingAmount)}</span>
        </Link>
        <Link to="/calendar" className="lf-stat">
          <span className="lf-stat-label">Hearings</span>
          <span className="lf-stat-value">
            {hearingsThisWeek}
            <span className="lf-stat-suffix">this week</span>
          </span>
        </Link>
      </section>

      <section className="lf-panel">
        <header className="lf-panel-head">
          <span className="lf-panel-label">Collections — last 7 months</span>
          {collectionDelta !== null && (
            <span className={`lf-delta ${collectionDelta < 0 ? "lf-delta--down" : ""}`}>
              {collectionDelta >= 0 ? "+" : ""}{collectionDelta}%
            </span>
          )}
        </header>
        <div className="lf-chart" role="img" aria-label="Monthly collections">
          {collections.map((c, idx) => (
            <div key={`${c.label}-${idx}`} className="lf-bar-col">
              <div
                className={`lf-bar ${idx === collections.length - 1 ? "lf-bar--active" : ""}`}
                style={{ height: `${maxCollection > 0 ? Math.max(8, (c.total / maxCollection) * 100) : 8}%` }}
                title={`${c.label}: ${compactKES(c.total)}`}
              />
              <span className="lf-bar-label">{c.label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="lf-feed" aria-label="Recent activity">
        {feed.length === 0 ? (
          <div className="lf-feed-empty">Nothing needs your attention right now.</div>
        ) : (
          feed.map((item) => (
            <Link key={item.id} to={item.to} className="lf-feed-row">
              <span className="lf-avatar" aria-hidden>{initialsOf(item.title)}</span>
              <span className="lf-feed-text">
                <span className="lf-feed-title">{item.title}</span>
                <span className="lf-feed-meta">{item.meta}</span>
              </span>
              <span className={`lf-pill lf-pill--${item.tone}`}>{item.badge}</span>
            </Link>
          ))
        )}
      </section>

      <PracticeGuide />
      <FirmProfileCard />
    </div>
  );
}
