import { useMemo } from "react";
import { format, startOfMonth } from "date-fns";
import {
  AlertCircle,
  ArrowDownLeft,
  Banknote,
  CheckCircle2,
  Clock,
  Scale,
  TrendingUp,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Doc } from "@convex/_generated/dataModel";

export type AgingBucket = "current" | "31-60" | "61-90" | "90+";

const UNPAID_STATUSES = ["sent", "overdue", "partially_paid"];

export function bucketFor(invoice: Doc<"invoices">, now: number): AgingBucket | null {
  if (!UNPAID_STATUSES.includes(invoice.status ?? "")) return null;
  const daysOverdue = Math.floor((now - invoice.dueDate) / 86_400_000);
  if (daysOverdue <= 30) return "current";
  if (daysOverdue <= 60) return "31-60";
  if (daysOverdue <= 90) return "61-90";
  return "90+";
}

interface BillingOverviewProps {
  invoices: Doc<"invoices">[];
  payments: Doc<"payments">[];
  unbilledTotal: number;
  unbilledCount: number;
  trustBalance: number;
  getClientName: (clientId: string) => string;
  onMarkPaid: (id: Doc<"invoices">["_id"]) => void;
  onSendReminder: (invoice: Doc<"invoices">) => void;
  onOpenBucket: (bucket: AgingBucket) => void;
}

interface Kpi {
  label: string;
  value: string;
  sub?: string;
  icon: typeof Clock;
  tone: "neutral" | "accent" | "danger" | "success";
}

const money = (n: number) => `KES ${Math.round(n).toLocaleString()}`;

export function BillingOverview({
  invoices,
  payments,
  unbilledTotal,
  unbilledCount,
  trustBalance,
  getClientName,
  onMarkPaid,
  onSendReminder,
  onOpenBucket,
}: BillingOverviewProps) {
  const now = Date.now();

  const derived = useMemo(() => {
    const unpaid = invoices.filter((i) => UNPAID_STATUSES.includes(i.status ?? ""));
    const outstanding = unpaid.reduce((s, i) => s + i.total, 0);
    const overdueList = unpaid.filter((i) => i.dueDate < now);
    const overdue = overdueList.reduce((s, i) => s + i.total, 0);

    const buckets: Record<AgingBucket, { amount: number; count: number }> = {
      current: { amount: 0, count: 0 },
      "31-60": { amount: 0, count: 0 },
      "61-90": { amount: 0, count: 0 },
      "90+": { amount: 0, count: 0 },
    };
    for (const inv of unpaid) {
      const b = bucketFor(inv, now);
      if (b) {
        buckets[b].amount += inv.total;
        buckets[b].count += 1;
      }
    }

    const monthStart = startOfMonth(now).getTime();
    const collectedThisMonth = payments
      .filter((p) => p.paymentDate >= monthStart)
      .reduce((s, p) => s + p.amount, 0);
    const paidAllTime = invoices.filter((i) => i.status === "paid").reduce((s, i) => s + i.total, 0);
    const collectionRate =
      paidAllTime + outstanding > 0 ? (paidAllTime / (paidAllTime + outstanding)) * 100 : 100;

    const over90Share = outstanding > 0 ? (buckets["90+"].amount / outstanding) * 100 : 0;

    // Research-backed attention queue: overdue first (oldest due date first),
    // then anything due within 7 days.
    const attention = [...unpaid]
      .filter((i) => i.dueDate < now + 7 * 86_400_000)
      .sort((a, b) => a.dueDate - b.dueDate)
      .slice(0, 8);

    return {
      outstanding,
      outstandingCount: unpaid.length,
      overdue,
      overdueCount: overdueList.length,
      buckets,
      over90Share,
      collectedThisMonth,
      collectionRate,
      netReceivables: Math.max(0, outstanding - trustBalance),
      attention,
    };
  }, [invoices, payments, trustBalance, now]);

  const kpis: Kpi[] = [
    {
      label: "Outstanding",
      value: money(derived.outstanding),
      sub: `${derived.outstandingCount} invoice${derived.outstandingCount === 1 ? "" : "s"} · net ${money(derived.netReceivables)} after trust`,
      icon: Scale,
      tone: "accent",
    },
    {
      label: "Overdue",
      value: money(derived.overdue),
      sub: `${derived.overdueCount} invoice${derived.overdueCount === 1 ? "" : "s"} past due`,
      icon: AlertCircle,
      tone: derived.overdue > 0 ? "danger" : "neutral",
    },
    {
      label: "Unbilled work",
      value: money(unbilledTotal),
      sub: `${unbilledCount} time entr${unbilledCount === 1 ? "y" : "ies"}`,
      icon: Clock,
      tone: "neutral",
    },
    {
      label: "Collected this month",
      value: money(derived.collectedThisMonth),
      sub: `${format(startOfMonth(now), "MMM d")} – today`,
      icon: ArrowDownLeft,
      tone: "success",
    },
    {
      label: "Collection rate",
      value: `${Math.round(derived.collectionRate)}%`,
      sub: derived.collectionRate >= 95 ? "On target (95%)" : "Target: 95%",
      icon: TrendingUp,
      tone: derived.collectionRate >= 95 ? "success" : "neutral",
    },
  ];

  const toneClass: Record<Kpi["tone"], string> = {
    neutral: "text-muted-foreground bg-muted/40",
    accent: "text-accent bg-accent/10",
    danger: "text-destructive bg-destructive/10",
    success: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10",
  };

  const bucketMeta: Array<{ key: AgingBucket; label: string; hint: string }> = [
    { key: "current", label: "Current", hint: "0–30 days" },
    { key: "31-60", label: "31–60", hint: "Follow up" },
    { key: "61-90", label: "61–90", hint: "Escalate" },
    { key: "90+", label: "90+", hint: "At risk" },
  ];

  return (
    <div className="space-y-2">
      {/* KPI row — kept to five metrics per dashboard best practice */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2">
        {kpis.map((kpi) => (
          <Card key={kpi.label} className="legal-panel legal-panel--static">
            <CardContent className="p-2">
              <div className={cn("inline-flex items-center gap-1.5 rounded-md px-2 py-1 mb-2")}>
                <kpi.icon className={cn("h-4 w-4", toneClass[kpi.tone].split(" ")[0])} />
                <span className="text-xs font-medium text-muted-foreground">{kpi.label}</span>
              </div>
              <p className="text-xl sm:text-2xl font-bold tabular-nums">{kpi.value}</p>
              {kpi.sub && <p className="text-[11px] text-muted-foreground mt-1 leading-snug">{kpi.sub}</p>}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* AR aging — click a bucket to inspect those invoices */}
      <Card className="legal-panel legal-panel--static">
        <CardContent className="p-2">
          <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
            <p className="text-sm font-semibold">Receivables aging</p>
            {derived.over90Share > 10 && (
              <Badge variant="outline" className="border-amber-500/50 text-amber-600 dark:text-amber-400 gap-1">
                <AlertCircle className="h-3 w-3" />
                {Math.round(derived.over90Share)}% of AR is 90+ days — review for write-off risk
              </Badge>
            )}
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
            {bucketMeta.map(({ key, label, hint }) => {
              const b = derived.buckets[key];
              const isRiskiest = key === "90+" && b.count > 0;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onOpenBucket(key)}
                  disabled={b.count === 0}
                  className={cn(
                    "text-left rounded-lg border p-2 transition-colors min-h-[44px]",
                    b.count === 0
                      ? "opacity-50 cursor-default"
                      : "hover:border-accent hover:bg-accent/5"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium">{label}</span>
                    <span className="text-[10px] text-muted-foreground">{hint}</span>
                  </div>
                  <p className="text-base font-bold tabular-nums mt-1">{money(b.amount)}</p>
                  <p className="text-[11px] text-muted-foreground">{b.count} invoice{b.count === 1 ? "" : "s"}</p>
                </button>
              );
            })}
          </div>
          {trustBalance > 0 && (
            <div className="mt-3 pt-3 border-t border-border flex items-center gap-2 text-xs text-muted-foreground">
              <Banknote className="h-3.5 w-3.5 shrink-0" />
              <span>
                Trust funds available: <strong>{money(trustBalance)}</strong> · Net receivables after trust:{" "}
                <strong>{money(derived.netReceivables)}</strong>
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Attention queue */}
      <Card className="legal-panel legal-panel--static">
        <CardContent className="p-2">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-semibold">Needs attention</p>
            <span className="text-xs text-muted-foreground">Overdue or due within 7 days</span>
          </div>
          {derived.attention.length === 0 ? (
            <div className="py-4 text-center">
              <CheckCircle2 className="h-8 w-8 mx-auto mb-2 text-emerald-500/70" />
              <p className="text-sm font-medium">Nothing overdue</p>
              <p className="text-xs text-muted-foreground mt-1">
                All invoices are current. Keep billing on your regular cadence.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {derived.attention.map((inv) => {
                const daysLate = Math.floor((now - inv.dueDate) / 86_400_000);
                return (
                  <li key={inv._id} className="py-3 flex flex-col sm:flex-row sm:items-center gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-medium">{inv.invoiceNumber}</span>
                        <Badge
                          variant="outline"
                          className={
                            daysLate > 0
                              ? "border-destructive/40 text-destructive"
                              : "border-amber-500/40 text-amber-600 dark:text-amber-400"
                          }
                        >
                          {daysLate > 0 ? `${daysLate}d late` : `due in ${-daysLate}d`}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5 truncate">
                        {getClientName(inv.clientId)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-semibold tabular-nums mr-2">
                        {money(inv.total)}
                      </span>
                      <Button variant="outline" size="sm" onClick={() => onSendReminder(inv)}>
                        Remind
                      </Button>
                      <Button size="sm" onClick={() => onMarkPaid(inv._id)}>
                        Mark paid
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
