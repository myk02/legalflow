import React from "react";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Briefcase } from "lucide-react";
import {
    PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend,
    BarChart, Bar, XAxis, YAxis, CartesianGrid,
    AreaChart, Area,
} from "recharts";

const STATUS_COLORS: Record<string, string> = {
    active: "#1a2744",
    intake: "#b8952a",
    review: "#d4af55",
    closed: "#6b7280",
    settled: "#2e7d32",
    open: "#4a5568",
    awaiting_client: "#c0392b",
};
const FALLBACK_COLORS = ["#1a2744", "#b8952a", "#d4af55", "#6b7280", "#4a5568", "#2e7d32", "#c0392b"];

function getStatusColor(status: string): string {
    return STATUS_COLORS[status.toLowerCase()] ?? FALLBACK_COLORS[0];
}

function getColor(index: number): string {
    return FALLBACK_COLORS[index % FALLBACK_COLORS.length];
}

interface ChartCardProps {
    title: string;
    children: React.ReactNode;
    height?: string;
}

function ChartCard({ title, children, height = "h-[300px]" }: ChartCardProps) {
    return (
        <Card className="legal-panel legal-panel--static border-0 shadow-none">
            <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">{title}</CardTitle>
            </CardHeader>
            <CardContent>
                <div className={`${height} w-full`}>
                    {children}
                </div>
            </CardContent>
        </Card>
    );
}

export function ReportsMatters() {
    const distribution = useQuery(api.reports.getCaseDistribution);

    if (!distribution) {
        return (
            <div className="flex h-[400px] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin" style={{ color: "var(--color-text-secondary)" }} />
            </div>
        );
    }

    const { metrics, byStatus, byPracticeArea, byType, volumeOverTime, caseAging, byAttorney } = distribution ?? {};

    if (!metrics) {
        return (
            <div className="flex h-[200px] items-center justify-center">
                <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
                    Unable to load matter statistics.
                </p>
            </div>
        );
    }

    const hasAnyData = byStatus?.length > 0;

    return (
        <div className="space-y-2">
            {/* KPI Cards */}
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                <article className="legal-stat-card">
                    <div className="flex items-center gap-2 mb-1">
                        <Briefcase className="h-4 w-4" style={{ color: "var(--color-accent)" }} />
                        <p className="legal-stat-label mb-0">Active Matters</p>
                    </div>
                    <p className="legal-stat-value text-xl">{metrics.activeMatters}</p>
                </article>
                <article className="legal-stat-card">
                    <div className="flex items-center gap-2 mb-1">
                        <Briefcase className="h-4 w-4" style={{ color: "var(--color-success)" }} />
                        <p className="legal-stat-label mb-0">Closed Matters</p>
                    </div>
                    <p className="legal-stat-value text-xl">{metrics.closedMatters}</p>
                </article>
                <article className="legal-stat-card">
                    <div className="flex items-center gap-2 mb-1">
                        <Briefcase className="h-4 w-4" style={{ color: "var(--color-accent)" }} />
                        <p className="legal-stat-label mb-0">Avg Resolution</p>
                    </div>
                    <p className="legal-stat-value text-xl">
                        {metrics.avgResolutionDays !== null ? `${metrics.avgResolutionDays} days` : "N/A"}
                    </p>
                </article>
                <article className="legal-stat-card">
                    <div className="flex items-center gap-2 mb-1">
                        <Briefcase className="h-4 w-4" style={{ color: "var(--color-accent)" }} />
                        <p className="legal-stat-label mb-0">Upcoming Deadlines</p>
                    </div>
                    <p className="legal-stat-value text-xl">{metrics.mattersWithDeadlines}</p>
                </article>
            </div>

            {!hasAnyData ? (
                <div className="flex h-[200px] items-center justify-center">
                    <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
                        No matters found. Create a matter to see distribution data.
                    </p>
                </div>
            ) : (
                <div className="grid gap-2 md:grid-cols-2">
                    {/* Case Status Distribution */}
                    <ChartCard title="Cases by Status">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={byStatus}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={55}
                                    outerRadius={90}
                                    paddingAngle={2}
                                    dataKey="value"
                                    nameKey="name"
                                    stroke="none"
                                >
                                    {byStatus.map((entry) => (
                                        <Cell key={entry.name} fill={getStatusColor(entry.name)} />
                                    ))}
                                </Pie>
                                <RechartsTooltip
                                    formatter={(value: number) => [value, "Matters"]}
                                    contentStyle={{
                                        borderRadius: "8px",
                                        border: "1px solid var(--color-border)",
                                        fontSize: "12px",
                                        background: "var(--color-surface)",
                                    }}
                                />
                                <Legend
                                    iconType="circle"
                                    formatter={(value: string) => (
                                        <span style={{ color: "var(--color-text-secondary)", fontSize: 12 }}>
                                            {value}
                                        </span>
                                    )}
                                />
                            </PieChart>
                        </ResponsiveContainer>
                    </ChartCard>

                    {/* Matters by Type */}
                    <ChartCard title="Matters by Type">
                        {byType.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart
                                    data={byType}
                                    layout="vertical"
                                    margin={{ top: 5, right: 30, left: 100, bottom: 5 }}
                                >
                                    <CartesianGrid
                                        strokeDasharray="3 3"
                                        horizontal={false}
                                        stroke="var(--color-border)"
                                    />
                                    <XAxis type="number" stroke="var(--color-text-secondary)" fontSize={12} />
                                    <YAxis
                                        dataKey="name"
                                        type="category"
                                        width={90}
                                        stroke="var(--color-text-secondary)"
                                        fontSize={12}
                                        tickLine={false}
                                        axisLine={false}
                                    />
                                    <RechartsTooltip
                                        formatter={(value: number) => [value, "Matters"]}
                                        contentStyle={{
                                            borderRadius: "8px",
                                            border: "1px solid var(--color-border)",
                                            fontSize: "12px",
                                            background: "var(--color-surface)",
                                        }}
                                    />
                                    <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                                        {byType.map((_entry, index) => (
                                            <Cell key={`cell-${index}`} fill={getColor(index)} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="flex h-full items-center justify-center">
                                <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>No data available</p>
                            </div>
                        )}
                    </ChartCard>

                    {/* Practice Area Distribution */}
                    <ChartCard title="Cases by Practice Area">
                        {byPracticeArea.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart
                                    data={byPracticeArea}
                                    layout="vertical"
                                    margin={{ top: 5, right: 30, left: 120, bottom: 5 }}
                                >
                                    <CartesianGrid
                                        strokeDasharray="3 3"
                                        horizontal={false}
                                        stroke="var(--color-border)"
                                    />
                                    <XAxis type="number" stroke="var(--color-text-secondary)" fontSize={12} />
                                    <YAxis
                                        dataKey="name"
                                        type="category"
                                        width={110}
                                        stroke="var(--color-text-secondary)"
                                        fontSize={12}
                                        tickLine={false}
                                        axisLine={false}
                                    />
                                    <RechartsTooltip
                                        formatter={(value: number) => [value, "Matters"]}
                                        contentStyle={{
                                            borderRadius: "8px",
                                            border: "1px solid var(--color-border)",
                                            fontSize: "12px",
                                            background: "var(--color-surface)",
                                        }}
                                    />
                                    <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                                        {byPracticeArea.map((_entry, index) => (
                                            <Cell key={`cell-${index}`} fill={getColor(index)} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="flex h-full items-center justify-center">
                                <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>No data available</p>
                            </div>
                        )}
                    </ChartCard>

                    {/* Case Volume Over Time */}
                    <ChartCard title="Case Volume (12 months)">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart
                                data={volumeOverTime}
                                margin={{ top: 5, right: 10, left: -10, bottom: 5 }}
                            >
                                <defs>
                                    <linearGradient id="colorOpened" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="var(--color-accent)" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="var(--color-accent)" stopOpacity={0} />
                                    </linearGradient>
                                    <linearGradient id="colorClosed" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#6b7280" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#6b7280" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid
                                    strokeDasharray="3 3"
                                    stroke="var(--color-border)"
                                />
                                <XAxis
                                    dataKey="month"
                                    fontSize={11}
                                    tickLine={false}
                                    axisLine={false}
                                    stroke="var(--color-text-secondary)"
                                />
                                <YAxis
                                    fontSize={11}
                                    tickLine={false}
                                    axisLine={false}
                                    stroke="var(--color-text-secondary)"
                                    allowDecimals={false}
                                />
                                <RechartsTooltip
                                    contentStyle={{
                                        borderRadius: "8px",
                                        border: "1px solid var(--color-border)",
                                        fontSize: "12px",
                                        background: "var(--color-surface)",
                                    }}
                                />
                                <Legend
                                    iconType="circle"
                                    formatter={(value: string) => (
                                        <span style={{ color: "var(--color-text-secondary)", fontSize: 12 }}>
                                            {value === "opened" ? "Opened" : "Closed"}
                                        </span>
                                    )}
                                />
                                <Area
                                    type="monotone"
                                    dataKey="opened"
                                    stroke="var(--color-accent)"
                                    fill="url(#colorOpened)"
                                    strokeWidth={2}
                                />
                                <Area
                                    type="monotone"
                                    dataKey="closed"
                                    stroke="#6b7280"
                                    fill="url(#colorClosed)"
                                    strokeWidth={2}
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </ChartCard>

                    {/* Case Aging */}
                    <ChartCard title="Case Aging">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                                data={caseAging}
                                margin={{ top: 5, right: 10, left: 0, bottom: 5 }}
                            >
                                <CartesianGrid
                                    strokeDasharray="3 3"
                                    vertical={false}
                                    stroke="var(--color-border)"
                                />
                                <XAxis
                                    dataKey="range"
                                    fontSize={11}
                                    tickLine={false}
                                    axisLine={false}
                                    stroke="var(--color-text-secondary)"
                                />
                                <YAxis
                                    fontSize={11}
                                    tickLine={false}
                                    axisLine={false}
                                    stroke="var(--color-text-secondary)"
                                    allowDecimals={false}
                                />
                                <RechartsTooltip
                                    formatter={(value: number) => [value, "Matters"]}
                                    contentStyle={{
                                        borderRadius: "8px",
                                        border: "1px solid var(--color-border)",
                                        fontSize: "12px",
                                        background: "var(--color-surface)",
                                    }}
                                />
                                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                                    {caseAging.map((entry, index) => {
                                        const colors = ["#2e7d32", "#d4af55", "#b8952a", "#c0392b", "#8b0000"];
                                        return <Cell key={`cell-${index}`} fill={colors[index] || FALLBACK_COLORS[index]} />;
                                    })}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </ChartCard>

                    {/* Attorney Workload */}
                    <ChartCard title="Matters per Attorney">
                        {byAttorney.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart
                                    data={byAttorney}
                                    layout="vertical"
                                    margin={{ top: 5, right: 30, left: 120, bottom: 5 }}
                                >
                                    <CartesianGrid
                                        strokeDasharray="3 3"
                                        horizontal={false}
                                        stroke="var(--color-border)"
                                    />
                                    <XAxis type="number" stroke="var(--color-text-secondary)" fontSize={12} />
                                    <YAxis
                                        dataKey="name"
                                        type="category"
                                        width={110}
                                        stroke="var(--color-text-secondary)"
                                        fontSize={12}
                                        tickLine={false}
                                        axisLine={false}
                                    />
                                    <RechartsTooltip
                                        formatter={(value: number) => [value, "Matters"]}
                                        contentStyle={{
                                            borderRadius: "8px",
                                            border: "1px solid var(--color-border)",
                                            fontSize: "12px",
                                            background: "var(--color-surface)",
                                        }}
                                    />
                                    <Bar dataKey="value" radius={[0, 4, 4, 0]} fill="var(--color-accent)" />
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="flex h-full items-center justify-center">
                                <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>No data available</p>
                            </div>
                        )}
                    </ChartCard>
                </div>
            )}
        </div>
    );
}
