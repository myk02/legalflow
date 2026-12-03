import { useEffect, useMemo } from "react";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { useUser } from "@clerk/clerk-react";
import { useMatters } from "@/hooks/useMatters";
import { useClients } from "@/hooks/useClients";
import { useInvoices } from "@/hooks/useBilling";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/primitives";
import { format, startOfWeek, endOfWeek, addDays, startOfDay } from "date-fns";
import {
  Timer,
  Plus,
  Briefcase,
  Wallet,
  Gavel,
  Sparkles,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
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

const feedToneClass: Record<FeedTone, string> = {
  gold: "bg-accent/12 text-accent",
  green: "bg-success/12 text-success",
  blue: "bg-info/12 text-info",
  red: "bg-danger/12 text-danger",
  gray: "bg-muted text-muted-foreground",
};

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
    <div className="space-y-6">
      {isTrialActive && !trialStatus?.hasActiveSubscription && (
        <div className="flex flex-col gap-3 rounded-2xl border border-warning/25 bg-warning/[0.07] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-warning/15 text-warning">
              <Timer className="h-4 w-4" />
            </span>
            <p className="text-sm">
              <span className="font-semibold text-foreground">Trial active</span>
              <span className="ml-2 text-muted-foreground">
                {getDisplayDaysRemainingFromParts(countdown)} day{getDisplayDaysRemainingFromParts(countdown) === 1 ? "" : "s"} remaining
              </span>
            </p>
          </div>
          <Button size="sm" asChild>
            <Link to="/subscribe">Upgrade</Link>
          </Button>
        </div>
      )}

      {trialStatus?.inGracePeriod && !trialStatus?.hasActiveSubscription && (
        <div className="flex flex-col gap-3 rounded-2xl border border-warning/25 bg-warning/[0.07] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-warning/15 text-warning">
              <Timer className="h-4 w-4" />
            </span>
            <p className="text-sm">
              <span className="font-semibold text-foreground">Grace period</span>
              <span className="ml-2 text-muted-foreground">Subscribe to keep full access. Data preserved.</span>
            </p>
          </div>
          <Button size="sm" asChild>
            <Link to="/subscribe">Subscribe</Link>
          </Button>
        </div>
      )}

      <OverdueTasksAlert />

      <section className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-card via-card to-accent/[0.06] p-6 shadow-card sm:p-7">
        <div className="pointer-events-none absolute -right-16 -top-24 h-56 w-56 rounded-full bg-accent/10 blur-3xl" aria-hidden />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">
              <Sparkles className="h-3.5 w-3.5" /> Workspace overview
            </p>
            <h1 className="mt-2 font-display text-[1.9rem] font-semibold leading-tight tracking-tight text-foreground sm:text-[2.15rem]">
              {getGreeting()},{" "}
              <span className="italic text-accent">{firstName}</span>
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {format(new Date(), "EEEE, d MMMM yyyy")} · {activeMatters} active matter{activeMatters === 1 ? "" : "s"} in motion
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild className="shadow-soft">
              <Link to="/clients/new">
                <Plus className="h-4 w-4" /> New Client
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link to="/matters/new">
                <Plus className="h-4 w-4" /> New Matter
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Link to="/matters" className="block focus-visible:outline-none">
          <StatCard
            icon={Briefcase}
            label="Active matters"
            value={activeMatters}
            subtext={matters.length > activeMatters ? `${matters.length - activeMatters} closed` : "Across your practice"}
            tone="accent"
          />
        </Link>
        <Link to="/billing?tab=invoices" className="block focus-visible:outline-none">
          <StatCard
            icon={Wallet}
            label="Outstanding"
            value={compactKES(outstandingAmount)}
            subtext={`${unpaidInvoices.length} unpaid invoice${unpaidInvoices.length === 1 ? "" : "s"}`}
            tone="danger"
          />
        </Link>
        <Link to="/calendar" className="block focus-visible:outline-none">
          <StatCard
            icon={Gavel}
            label="Hearings this week"
            value={hearingsThisWeek}
            subtext="Scheduled in your calendar"
            tone="info"
          />
        </Link>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <section className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
            <header className="mb-6 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-[15px] font-semibold tracking-tight text-foreground">Collections</h2>
                <p className="mt-0.5 text-xs text-muted-foreground">Payments received over the last 7 months</p>
              </div>
              {collectionDelta !== null && (
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold",
                    collectionDelta < 0 ? "bg-danger/10 text-danger" : "bg-success/10 text-success"
                  )}
                >
                  {collectionDelta < 0 ? <ArrowDownRight className="h-3.5 w-3.5" /> : <ArrowUpRight className="h-3.5 w-3.5" />}
                  {collectionDelta >= 0 ? "+" : ""}{collectionDelta}%
                </span>
              )}
            </header>
            <div className="flex h-56 items-end gap-2 sm:gap-3" role="img" aria-label="Monthly collections">
              {collections.map((c, idx) => {
                const isCurrent = idx === collections.length - 1;
                const height = maxCollection > 0 ? Math.max(6, (c.total / maxCollection) * 100) : 6;
                return (
                  <div key={`${c.label}-${idx}`} className="group flex flex-1 flex-col items-center gap-2">
                    <div className="relative flex w-full flex-1 items-end">
                      <div
                        className={cn(
                          "w-full rounded-t-lg transition-all duration-500",
                          isCurrent
                            ? "bg-gradient-to-t from-accent to-accent-light shadow-gold"
                            : "bg-accent/20 group-hover:bg-accent/35"
                        )}
                        style={{ height: `${height}%` }}
                        title={`${c.label}: ${compactKES(c.total)}`}
                      />
                    </div>
                    <span
                      className={cn(
                        "text-[11px] font-medium",
                        isCurrent ? "font-semibold text-foreground" : "text-muted-foreground"
                      )}
                    >
                      {c.label}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="mt-5 flex items-center justify-between border-t border-border/60 pt-4 text-xs">
              <span className="text-muted-foreground">This month</span>
              <span className="font-semibold tabular-nums text-foreground">{compactKES(currMonthTotal)}</span>
            </div>
          </section>

          <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
            <header className="flex items-center justify-between border-b border-border/60 px-5 py-4">
              <div>
                <h2 className="text-[15px] font-semibold tracking-tight text-foreground">Recent activity</h2>
                <p className="mt-0.5 text-xs text-muted-foreground">What needs your attention</p>
              </div>
              <Link
                to="/calendar"
                className="text-xs font-semibold text-accent transition-colors hover:text-accent-light"
              >
                View all
              </Link>
            </header>
            {feed.length === 0 ? (
              <div className="px-5 py-12 text-center text-sm text-muted-foreground">
                Nothing needs your attention right now.
              </div>
            ) : (
              <ul className="divide-y divide-border/60">
                {feed.map((item) => (
                  <li key={item.id}>
                    <Link
                      to={item.to}
                      className="group flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-muted/60"
                    >
                      <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl border border-accent/15 bg-accent/10 text-xs font-semibold text-accent">
                        {initialsOf(item.title)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-foreground group-hover:text-accent">
                          {item.title}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">{item.meta}</span>
                      </span>
                      <span
                        className={cn(
                          "flex-shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                          feedToneClass[item.tone]
                        )}
                      >
                        {item.badge}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="space-y-6">
          <PracticeGuide />
          <FirmProfileCard />
        </div>
      </div>
    </div>
  );
}
