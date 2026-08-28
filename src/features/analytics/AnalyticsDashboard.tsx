import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { BarChart3, DollarSign, Clock, Scale, Users } from "lucide-react";
import { LegalPageShell } from "@/components/layout/LegalPageShell";

export function AnalyticsDashboard() {
  const matters = useQuery(api.matters.getAll);
  const clients = useQuery(api.clients.list);
  const timeEntries = useQuery(api.timeEntries.list);
  const invoices = useQuery(api.invoices.list);

  const activeMatters = matters?.filter((m) => m.status !== "closed").length || 0;
  const totalClients = clients?.length || 0;
  const totalBillableHours =
    (timeEntries?.reduce((sum, entry) => sum + entry.duration, 0) || 0) / 60;
  const totalRevenue = invoices?.reduce((sum, inv) => sum + inv.total, 0) || 0;
  const paidRevenue =
    invoices?.filter((inv) => inv.status === "paid").reduce((sum, inv) => sum + inv.total, 0) || 0;

  const stats = [
    { label: "Revenue", value: `KES ${totalRevenue.toLocaleString()}`, icon: DollarSign },
    { label: "Active matters", value: String(activeMatters), icon: Scale },
    { label: "Billable hours", value: totalBillableHours.toFixed(1), icon: Clock },
    { label: "Clients", value: String(totalClients), icon: Users },
  ];

  return (
    <LegalPageShell
      title="Analytics"
      description="Key numbers from your practice"
      icon={BarChart3}
    >
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon }) => (
          <article key={label} className="legal-stat-card">
            <div className="legal-stat-card__icon" aria-hidden>
              <Icon className="h-4 w-4" />
            </div>
            <p className="legal-stat-card__label">{label}</p>
            <p className="legal-stat-card__value">{value}</p>
          </article>
        ))}
      </div>

      <section className="legal-panel legal-panel--static mt-2">
        <div className="legal-panel-body py-5 px-5 space-y-2">
          <h2 className="text-sm font-semibold" style={{ color: "var(--color-text-primary)" }}>
            Revenue summary
          </h2>
          <ul className="space-y-2 text-sm" style={{ color: "var(--color-text-secondary)" }}>
            <li className="flex justify-between gap-2">
              <span>Total billed</span>
              <span className="font-medium" style={{ color: "var(--color-text-primary)" }}>
                KES {totalRevenue.toLocaleString()}
              </span>
            </li>
            <li className="flex justify-between gap-2">
              <span>Collected</span>
              <span className="font-medium" style={{ color: "var(--color-success, #16a34a)" }}>
                KES {paidRevenue.toLocaleString()}
              </span>
            </li>
            <li className="flex justify-between gap-2">
              <span>Outstanding</span>
              <span className="font-medium" style={{ color: "var(--color-text-primary)" }}>
                KES {(totalRevenue - paidRevenue).toLocaleString()}
              </span>
            </li>
          </ul>
        </div>
      </section>
    </LegalPageShell>
  );
}

export default AnalyticsDashboard;
