import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, TrendingUp, Users, DollarSign, Clock } from "lucide-react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

export function ReportsOverview() {
  const stats = useQuery(api.reports.getDashboardStats);
  const revenueTrends = useQuery(api.reports.getRevenueTrends, { range: "6months" });

  if (!stats || !revenueTrends) {
    return (
      <div className="flex h-[200px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin opacity-50" />
      </div>
    );
  }

  const statCards = [
    { label: "Active cases", value: String(stats.activeCases), icon: Users },
    { label: "Monthly revenue", value: `KES ${stats.monthlyRevenue.toLocaleString()}`, icon: DollarSign },
    { label: "Billable hours", value: stats.monthlyBillableHours.toFixed(1), icon: Clock },
    { label: "Outstanding", value: `KES ${stats.outstandingAmount.toLocaleString()}`, icon: TrendingUp },
  ];

  return (
    <div className="space-y-2">
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map(({ label, value, icon: Icon }) => (
          <article key={label} className="legal-stat-card">
            <div className="flex items-center gap-2 mb-1">
              <Icon className="h-4 w-4" style={{ color: "var(--color-accent)" }} />
              <p className="legal-stat-label mb-0">{label}</p>
            </div>
            <p className="legal-stat-value text-xl">{value}</p>
          </article>
        ))}
      </div>

      <Card className="legal-panel legal-panel--static border-0 shadow-none col-span-full">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold">Revenue trend</CardTitle>
        </CardHeader>
        <CardContent className="pl-2">
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueTrends}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-accent)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="var(--color-accent)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="name" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip />
                <Area type="monotone" dataKey="value" stroke="var(--color-accent)" fill="url(#colorRevenue)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
