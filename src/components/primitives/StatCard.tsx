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

const toneSurfaceClass: Record<StatTone, string> = {
  accent: "bg-accent/10 border-accent/15",
  success: "bg-success/10 border-success/15",
  warning: "bg-warning/10 border-warning/15",
  danger: "bg-danger/10 border-danger/15",
  info: "bg-info/10 border-info/15",
  muted: "bg-muted border-border",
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
 */
export function StatCard({ icon: Icon, label, value, subtext, tone = "accent", className }: StatCardProps) {
  return (
    <article
      className={cn(
        "group relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:shadow-card-hover",
        className
      )}
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <div
          className={cn(
            "flex h-9 w-9 items-center justify-center rounded-xl border transition-transform duration-300 group-hover:scale-105",
            toneSurfaceClass[tone]
          )}
        >
          <Icon className={cn("h-4 w-4", toneTextClass[tone])} aria-hidden />
        </div>
        <p className="text-right text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">{label}</p>
      </div>
      <p className="text-[1.75rem] font-bold leading-none tracking-tight tabular-nums text-foreground">{value}</p>
      {subtext ? <p className="mt-2 text-xs text-muted-foreground">{subtext}</p> : null}
    </article>
  );
}
