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
import { motion, MotionConfig, type Variants } from "framer-motion";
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
  if (n >= 1_000_000)
    return `KES ${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}m`;
  if (n >= 1_000) return `KES ${Math.round(n / 1_000)}k`;
  return `KES ${n.toLocaleString()}`;
};

const initialsOf = (t: string) =>
  t
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("") || "·";

const isHearing = (
  type?: string,
  title?: string,
  flag?: boolean
) =>
  flag === true ||
  `${type ?? ""} ${title ?? ""}`.toLowerCase().includes("hearing");

const containerVariants: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.06, delayChildren: 0.05 },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: [0.21, 0.47, 0.32, 0.98] },
  },
};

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

  const trialStatus = useQuery(
    api.trial.getTrialStatus,
    user?.id ? { clerkId: user.id } : "skip"
  );
  const countdown = useTrialCountdown(trialStatus?.trialEndDate);

  // Redirect once when no firm settings record exists (first-time setup).
  useEffect(() => {
    if (settings === null) {
      navigate("/onboarding", { replace: true });
    }
  }, [settings, navigate]);

  const activeMatters = useMemo(
    () => matters.filter((m) => m.status !== "closed").length,
    [matters]
  );

  const unpaidInvoices = useMemo(
    () =>
      invoices.filter(
        (i) =>
          i.status === "sent" ||
          i.status === "overdue" ||
          i.status === "partially_paid"
      ),
    [invoices]
  );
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

  // Collections — paid invoices per month, last 7 months (current month last).
  const collections = useMemo(() => {
    const now = new Date();
    return Array.from({ length: 7 }, (_, idx) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (6 - idx), 1);
      const total = invoices
        .filter((i) => {
          if (i.status !== "paid") return false;
          const pd = new Date(i.paidDate ?? i.issueDate);
          return (
            pd.getMonth() === d.getMonth() && pd.getFullYear() === d.getFullYear()
          );
        })
        .reduce((acc, i) => acc + i.total, 0);
      return { label: format(d, "MMM"), total };
    });
  }, [invoices]);

  const maxCollection = Math.max(...collections.map((c) => c.total));
  const prevMonthTotal = collections[5]?.total ?? 0;
  const currMonthTotal = collections[6]?.total ?? 0;
  const collectionDelta =
    prevMonthTotal > 0
      ? Math.round(((currMonthTotal - prevMonthTotal) / prevMonthTotal) * 100)
      : null;

  // Activity feed — hearings, invoices, signatures, new leads.
  const feed = useMemo<FeedItem[]>(() => {
    const clientName = (clientId: string) =>
      clients.find((c) => c._id === clientId)?.name ?? "Client";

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
        const matterTitle = a.matterId
          ? matters.find((m) => m._id === a.matterId)?.title
          : undefined;
        items.push({
          id: `apt-${a._id}`,
          title: a.title || "Appointment",
          meta:
            [
              isHearing(a.type ?? undefined, a.title ?? undefined, (a as { isHearing?: boolean }).isHearing)
                ? "Hearing"
                : (a.type ?? "Meeting"),
              matterTitle,
              format(d, "h:mm a"),
            ]
              .filter(Boolean)
              .join(" · ") || format(d, "EEE"),
          badge: format(d, "EEE").toUpperCase(),
          tone: "gold",
          to: "/calendar",
        });
      });

    (leadRecords ?? [])
      .filter((l) => l.status === "new")
      .slice(0, 2)
      .forEach((l) => {
        items.push({
          id: `lead-${l._id}`,
          title: l.name || "New lead",
          meta: [l.practiceArea, l.source].filter(Boolean).join(" · ") || "Intake",
          badge: "NEW",
          tone: "gold",
          to: "/intake",
        });
      });

    (signatures ?? [])
      .filter((s) => ["pending", "sent", "viewed"].includes(s.status))
      .slice(0, 3)
      .forEach((s) => {
        items.push({
          id: `sig-${s._id}`,
          title: s.documentName,
          meta: `Signature · ${s.recipientName}`,
          badge: "SENT",
          tone: "blue",
          to: "/signing",
        });
      });

    [...invoices]
      .sort((a, b) => (b.issueDate ?? 0) - (a.issueDate ?? 0))
      .slice(0, 4)
      .forEach((inv) => {
        const badgeMap: Record<string, { badge: string; tone: FeedTone }> = {
          paid: { badge: "PAID", tone: "green" },
          overdue: { badge: "OVERDUE", tone: "red" },
          sent: { badge: "DUE", tone: "gold" },
          partially_paid: { badge: "PARTIAL", tone: "gold" },
          draft: { badge: "DRAFT", tone: "gray" },
        };
        const b = badgeMap[inv.status ?? "draft"] ?? badgeMap.draft;
        items.push({
          id: `inv-${inv._id}`,
          title: inv.invoiceNumber
            ? `Invoice ${inv.invoiceNumber}`
            : "Invoice",
          meta: `${clientName(inv.clientId)} · ${compactKES(inv.total)}`,
          badge: b.badge,
          tone: b.tone,
          to: "/billing?tab=invoices",
        });
      });

    return items.slice(0, 8);
  }, [appointments, leadRecords, signatures, invoices, clients, matters]);

  if (isLoading || settings === undefined || settings === null) {
    return <DashboardSkeleton />;
  }

  const isTrialActive =
    trialStatus?.isTrialActive === true && !trialStatus?.hasActiveSubscription;

  const firstName =
    user?.firstName ||
    (user?.fullName ? user.fullName.split(" ")[0] : undefined) ||
    "there";

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-72 overflow-visible">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_50%_-18%,color-mix(in_srgb,var(--color-accent)_16%,transparent),transparent_70%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(color-mix(in_srgb,var(--color-text-secondary)_14%,transparent)_1px,transparent_1px)] [background-size:22px_22px] opacity-40 [mask-image:radial-gradient(ellipse_55%_55%_at_50%_0%,#000_45%,transparent_100%)]" />
        </div>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="lf-dash relative"
        >
          {isTrialActive && !trialStatus?.hasActiveSubscription && (
            <motion.div variants={itemVariants}>
              <Card className="rounded-xl border-accent/25 bg-gradient-to-r from-accent/[0.09] via-accent/[0.04] to-transparent shadow-[0_8px_30px_-16px_color-mix(in_srgb,var(--color-accent)_45%,transparent)]">
                <CardContent className="flex items-center justify-between p-2">
                  <div className="flex items-center gap-2">
                    <Timer className="h-4 w-4 text-accent" />
                    <p className="text-sm">
                      <span className="font-medium text-accent">Trial active</span>
                      <span className="text-muted-foreground ml-2">
                        {getDisplayDaysRemainingFromParts(countdown)} day
                        {getDisplayDaysRemainingFromParts(countdown) === 1 ? "" : "s"}{" "}
                        remaining
                      </span>
                    </p>
                  </div>
                  <Button
                    size="sm"
                    className="bg-[linear-gradient(135deg,#D9BE6B,#C8A951)] font-semibold text-black shadow-[0_6px_20px_-6px_rgba(200,169,81,0.65)] transition-all hover:brightness-105 active:scale-[0.98]"
                    asChild
                  >
                    <Link to="/subscribe">Upgrade</Link>
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {trialStatus?.inGracePeriod && !trialStatus?.hasActiveSubscription && (
            <motion.div variants={itemVariants}>
              <Card className="rounded-xl border-amber-500/25 bg-gradient-to-r from-amber-500/[0.08] via-amber-500/[0.03] to-transparent">
                <CardContent className="flex items-center justify-between p-2">
                  <div className="flex items-center gap-2">
                    <Timer className="h-4 w-4 text-amber-500" />
                    <p className="text-sm">
                      <span className="font-medium text-amber-500">
                        Grace period active
                      </span>
                      <span className="text-muted-foreground ml-2">
                        Subscribe now to keep full access. Your data is preserved.
                      </span>
                    </p>
                  </div>
                  <Button
                    size="sm"
                    className="bg-amber-500 text-white hover:bg-amber-500/90"
                    asChild
                  >
                    <Link to="/subscribe">Subscribe now</Link>
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          )}

          <motion.div variants={itemVariants}>
            <OverdueTasksAlert />
          </motion.div>

          <motion.header variants={itemVariants} className="lf-hero">
            <div aria-hidden className="lf-hero-glow lf-hero-glow--a" />
            <div aria-hidden className="lf-hero-glow lf-hero-glow--b" />
            <div className="lf-hero-content">
              <h1 className="lf-greeting">
                {getGreeting()}, <span className="lf-greeting-name">{firstName}</span>
              </h1>
              <div className="lf-hero-actions">
                <Button
                  className="lf-btn-gold"
                  asChild
                >
                  <Link to="/clients/new">
                    <Plus className="h-4 w-4 mr-1.5" />
                    New Client
                  </Link>
                </Button>
                <Button variant="outline" className="lf-btn-ghost" asChild>
                  <Link to="/matters/new">
                    <Plus className="h-4 w-4 mr-1.5" />
                    New Matter
                  </Link>
                </Button>
              </div>
            </div>
          </motion.header>

          <motion.section variants={itemVariants} className="lf-stats">
            <Link to="/matters" className="lf-stat lf-stat--emerald">
              <span className="lf-stat-label">Active Matters</span>
              <span className="lf-stat-value">{activeMatters}</span>
            </Link>
            <Link to="/billing?tab=invoices" className="lf-stat lf-stat--gold">
              <span className="lf-stat-label">Unpaid</span>
              <span className="lf-stat-value">{compactKES(outstandingAmount)}</span>
            </Link>
            <Link to="/calendar" className="lf-stat lf-stat--blue">
              <span className="lf-stat-label">Hearings</span>
              <span className="lf-stat-value">
                {hearingsThisWeek}
                <span className="lf-stat-suffix">this week</span>
              </span>
            </Link>
          </motion.section>

          <motion.section variants={itemVariants} className="lf-panel">
            <header className="lf-panel-head">
              <span className="lf-panel-label">Collections</span>
              {collectionDelta !== null && (
                <span
                  className={`lf-delta ${
                    collectionDelta < 0 ? "lf-delta--down" : ""
                  }`}
                >
                  {collectionDelta >= 0 ? "+" : ""}
                  {collectionDelta}%
                </span>
              )}
            </header>
            <div className="lf-chart" role="img" aria-label="Monthly collections, last 7 months">
              {collections.map((c, idx) => (
                <div key={`${c.label}-${idx}`} className="lf-bar-col">
                  <div
                    className={`lf-bar ${
                      idx === collections.length - 1 ? "lf-bar--active" : ""
                    }`}
                    style={{
                      height: `${
                        maxCollection > 0
                          ? Math.max(8, (c.total / maxCollection) * 100)
                          : 8
                      }%`,
                    }}
                    title={`${c.label}: ${compactKES(c.total)}`}
                  />
                  <span className="lf-bar-label">{c.label}</span>
                </div>
              ))}
            </div>
          </motion.section>

          <motion.section variants={itemVariants} className="lf-feed" aria-label="Recent activity">
            {feed.length === 0 ? (
              <div className="lf-feed-empty">
                Nothing needs your attention right now.
              </div>
            ) : (
              feed.map((item) => (
                <Link key={item.id} to={item.to} className="lf-feed-row">
                  <span className="lf-avatar" aria-hidden>
                    {initialsOf(item.title)}
                  </span>
                  <span className="lf-feed-text">
                    <span className="lf-feed-title">{item.title}</span>
                    <span className="lf-feed-meta">{item.meta}</span>
                  </span>
                  <span className={`lf-pill lf-pill--${item.tone}`}>
                    {item.badge}
                  </span>
                </Link>
              ))
            )}
          </motion.section>

          <motion.div variants={itemVariants}>
            <PracticeGuide />
          </motion.div>
          <motion.div variants={itemVariants}>
            <FirmProfileCard />
          </motion.div>
        </motion.div>
      </div>
    </MotionConfig>
  );
}
