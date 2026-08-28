import React from "react";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from "recharts";

export function ReportsFinancials() {
    const revenueTrends = useQuery(api.reports.getRevenueTrends, { range: "year" });
    const stats = useQuery(api.reports.getDashboardStats);

    const hasValidTrends = Array.isArray(revenueTrends);
    const hasValidStats = !!stats && typeof (stats as any).outstandingAmount === 'number';
    if (!hasValidTrends || !hasValidStats) {
        return (
            <div className="flex h-[400px] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin" style={{ color: "var(--color-text-secondary)" }} />
            </div>
        );
    }

    return (
        <div className="space-y-2">
            <div className="grid gap-2 md:grid-cols-3">
                <Card className="legal-panel legal-panel--static border-0 shadow-none">
                    <CardHeader>
                        <CardTitle>Total Revenue (YTD)</CardTitle>
                        <CardDescription>Paid invoices this year</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="legal-stat-value text-xl">
                            KES {revenueTrends.reduce((acc, curr) => acc + curr.value, 0).toLocaleString()}
                        </div>
                    </CardContent>
                </Card>
                <Card className="legal-panel legal-panel--static border-0 shadow-none">
                    <CardHeader>
                        <CardTitle>Outstanding Invoices</CardTitle>
                        <CardDescription>Total unpaid amount</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="legal-stat-value text-xl" style={{ color: "var(--color-danger)" }}>
                            KES {(stats as any).outstandingAmount.toLocaleString()}
                        </div>
                    </CardContent>
                </Card>
                <Card className="legal-panel legal-panel--static border-0 shadow-none">
                    <CardHeader>
                        <CardTitle>Average Monthly Revenue</CardTitle>
                        <CardDescription>Based on last 6 months</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="legal-stat-value text-xl">
                            KES {(revenueTrends.reduce((acc, curr) => acc + curr.value, 0) / revenueTrends.length).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                        </div>
                    </CardContent>
                </Card>
            </div>

            <Card className="legal-panel legal-panel--static border-0 shadow-none">
                <CardHeader>
                    <CardTitle className="text-sm font-semibold">Revenue History</CardTitle>
                    <CardDescription>Monthly revenue over the last 6 months</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="h-[400px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                                data={revenueTrends}
                                margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                            >
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" />
                                <XAxis dataKey="name" stroke="var(--color-text-secondary)" />
                                <YAxis
                                    tickFormatter={(value) => `KES ${value}`}
                                    stroke="var(--color-text-secondary)"
                                />
                                <Tooltip
                                    formatter={(value: number) => [`KES ${value.toLocaleString()}`, "Revenue"]}
                                    cursor={{ fill: "var(--color-bg)" }}
                                />
                                <Legend />
                                <Bar dataKey="value" name="Revenue" fill="var(--color-accent)" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
