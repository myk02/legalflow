import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type StatTone = "accent" | "success" | "warning" | "danger" | "info" | "muted";

const toneTextClass: Record<StatTone, string> = {
  accent: "text-accent",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
  info: "text-info",
  muted: "text-muted-foreground",
};

interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  /** Secondary line under the value (replaces hand-rolled `legal-stat-meta`). */
  subtext?: ReactNode;
  tone?: StatTone;
  className?: string;
}

/**
 * Single stat-card primitive for the whole app.
 * Replaces hand-rolled `legal-stat-card` articles, `CompactStat`,
 * and the one-off `neuomorphic-card` stat usage.
 * Square-corner system: no border-radius utilities here on purpose.
 */
export function StatCard({ icon: Icon, label, value, subtext, tone = "accent", className }: StatCardProps) {
  return (
    <article className={cn("border border-border bg-card p-4 shadow-card", className)}>
      <div className="mb-1 flex items-center gap-2">
        <Icon className={cn("h-4 w-4", toneTextClass[tone])} aria-hidden />
        <p className="mb-0 text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
      </div>
      <p className="text-xl font-bold tabular-nums text-foreground">{value}</p>
      {subtext ? <p className="mt-1 text-xs text-muted-foreground">{subtext}</p> : null}
    </article>
  );
}
