/**
 * Document Statistics Cards
 */

import { FileText, Upload, Sparkles, BookMarked } from "lucide-react";

interface DocumentStatsProps {
  stats: {
    total: number;
    thisWeek: number;
    analyzed: number;
    templates: number;
  };
}

export const DocumentStats = ({ stats }: DocumentStatsProps) => {
  const statCards = [
    { label: "Total documents", value: stats.total, icon: FileText },
    { label: "Uploaded this week", value: stats.thisWeek, icon: Upload },
    { label: "AI analyzed", value: stats.analyzed, icon: Sparkles },
    { label: "Templates", value: stats.templates, icon: BookMarked },
  ];

  return (
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
      {statCards.map(({ label, value, icon: Icon }) => (
        <article key={label} className="legal-stat-card">
          <div className="flex items-center gap-2 mb-1">
            <Icon className="h-4 w-4" style={{ color: "var(--color-accent)" }} />
            <p className="legal-stat-label mb-0">{label}</p>
          </div>
          <p className="legal-stat-value text-xl tabular-nums">{value}</p>
        </article>
      ))}
    </div>
  );
};
