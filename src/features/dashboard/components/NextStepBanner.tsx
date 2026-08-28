import { Link } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface NextStepBannerProps {
  hasClients: boolean;
  hasMatters: boolean;
  hasTimeEntries: boolean;
  hasInvoices: boolean;
}

/** One actionable nudge — replaces the full workflow grid on the dashboard. */
export function NextStepBanner({
  hasClients,
  hasMatters,
  hasTimeEntries,
  hasInvoices,
}: NextStepBannerProps) {
  const step = !hasClients
    ? {
        title: "Add your first client",
        description: "Clients are the foundation for matters, billing, and documents.",
        href: "/clients/new",
        cta: "Create client",
      }
    : !hasMatters
      ? {
          title: "Open your first matter",
          description: "Track cases, time, tasks, and invoices under a matter.",
          href: "/matters/new",
          cta: "Create matter",
        }
      : !hasTimeEntries
        ? {
            title: "Log billable time",
            description: "Record hours so you can invoice accurately.",
            href: "/billing",
            cta: "Log time",
          }
        : !hasInvoices
          ? {
              title: "Send your first invoice",
              description: "Turn logged time into revenue from Billing.",
              href: "/billing",
              cta: "Create invoice",
            }
          : {
              title: "You're set up",
              description: "Review today's calendar or explore any area below.",
              href: "/calendar",
              cta: "Open calendar",
            };

  return (
    <div
      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border px-5 py-4"
      style={{
        background: "var(--color-surface)",
        borderColor: "var(--color-border)",
        boxShadow: "var(--shadow-card)",
      }}
    >
      <div className="flex items-start gap-2 min-w-0">
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
          style={{ background: "rgba(184, 149, 42, 0.12)", color: "var(--color-accent)" }}
        >
          <Sparkles className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold" style={{ color: "var(--color-text-primary)" }}>
            Suggested next step
          </p>
          <p className="text-sm font-medium mt-0.5" style={{ color: "var(--color-text-primary)" }}>
            {step.title}
          </p>
          <p className="text-xs mt-1" style={{ color: "var(--color-text-secondary)" }}>
            {step.description}
          </p>
        </div>
      </div>
      <Button className="legal-btn-primary border-0 shrink-0" asChild>
        <Link to={step.href}>
          {step.cta}
          <ArrowRight className="h-4 w-4 ml-2" />
        </Link>
      </Button>
    </div>
  );
}
