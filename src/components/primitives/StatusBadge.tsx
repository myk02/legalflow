import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type BadgeVariant = "default" | "secondary" | "destructive" | "outline" | "success" | "warning" | "danger" | "highlight";

/**
 * Single status → color mapping for matters, invoices, signatures,
 * trust, payments, tasks and portal states.
 * Replaces `CompactBadge` (AI-only) and hand-rolled status spans.
 */
const statusVariantMap: Record<string, BadgeVariant> = {
  // positive
  active: "success",
  paid: "success",
  signed: "success",
  completed: "success",
  resolved: "success",
  reconciled: "success",
  delivered: "success",
  confirmed: "success",
  converted: "success",
  qualified: "success",
  // attentive
  pending: "warning",
  sent: "warning",
  viewed: "warning",
  contacted: "warning",
  new: "warning",
  draft: "secondary",
  // negative
  overdue: "danger",
  declined: "danger",
  expired: "danger",
  failed: "danger",
  lost: "danger",
  at_risk: "danger",
  // informational
  in_progress: "highlight",
  open: "highlight",
  partial: "highlight",
  refunded: "highlight",
};

function formatStatus(status: string): string {
  return status
    .split(/[_-]+/)
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ");
}

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const key = status.toLowerCase().replace(/[\s-]+/g, "_");
  const variant = statusVariantMap[key] ?? "outline";
  return (
    <Badge variant={variant} className={className ? cn(className) : undefined}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" aria-hidden />
      {formatStatus(status)}
    </Badge>
  );
}
