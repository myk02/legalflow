/**
 * Document Statistics Cards
 */

import { FileText, Upload, Sparkles, BookMarked } from "lucide-react";
import { StatCard } from "@/components/primitives";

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
      {statCards.map(({ label, value, icon }) => (
        <StatCard key={label} icon={icon} label={label} value={value} />
      ))}
    </div>
  );
};
