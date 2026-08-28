import { useMemo } from "react";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Link } from "react-router-dom";
import { useClients } from "@/hooks/useClients";
import { useMatters } from "@/hooks/useMatters";

function statusBadgeClass(status: string) {
  switch (status) {
    case "paid":
      return "legal-badge legal-badge--paid";
    case "overdue":
      return "legal-badge legal-badge--overdue";
    case "sent":
      return "legal-badge legal-badge--pending";
    case "draft":
      return "legal-badge legal-badge--draft";
    default:
      return "legal-badge legal-badge--pending";
  }
}

function statusLabel(status: string) {
  if (status === "sent") return "Pending";
  return status.charAt(0).toUpperCase() + status.slice(1);
}

export function RecentInvoicesCard() {
  const invoices = useQuery(api.invoices.list);
  const { clients } = useClients();
  const { matters } = useMatters();

  const recent = useMemo(() => {
    return [...(invoices ?? [])]
      .sort((a, b) => (b.issueDate ?? 0) - (a.issueDate ?? 0))
      .slice(0, 6);
  }, [invoices]);

  const clientName = (clientId: string) =>
    clients.find((c) => c._id === clientId)?.name ?? "—";

  const matterTitle = (matterId?: string) =>
    matterId ? matters.find((m) => m._id === matterId)?.title : null;

  return (
    <section className="legal-panel h-full flex flex-col">
      <div className="legal-panel-header">
        <h2 className="legal-panel-title">Recent Invoices</h2>
      </div>
      <div className="legal-panel-body flex-1">
        {recent.length === 0 ? (
          <p className="text-sm py-4 text-center" style={{ color: "var(--color-text-secondary)" }}>
            No invoices yet.
          </p>
        ) : (
          <div className="legal-table-wrap">
            <table className="legal-table">
              <thead>
                <tr>
                  <th>Invoice #</th>
                  <th>Client / Case</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((inv) => {
                  const title = matterTitle(inv.matterId);
                  return (
                    <tr key={inv._id}>
                      <td className="font-medium">{inv.invoiceNumber ?? "—"}</td>
                      <td>
                        <span className="block truncate max-w-[200px]">{clientName(inv.clientId)}</span>
                        {title && (
                          <span
                            className="block text-xs truncate max-w-[200px]"
                            style={{ color: "var(--color-text-secondary)" }}
                          >
                            {title}
                          </span>
                        )}
                      </td>
                      <td className="font-semibold tabular-nums">
                        KES {inv.total.toLocaleString()}
                      </td>
                      <td>
                        <span className={statusBadgeClass(inv.status)}>{statusLabel(inv.status)}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <div className="legal-panel-footer">
        <Link to="/billing" className="legal-link-gold">
          View All Invoices ?
        </Link>
      </div>
    </section>
  );
}
