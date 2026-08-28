import React from "react";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, User } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export function ReportsStaff() {
    const metrics = useQuery(api.reports.getAttorneyMetrics);

    if (!metrics) {
        return (
            <div className="flex h-[400px] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin" style={{ color: "var(--color-text-secondary)" }} />
            </div>
        );
    }

    return (
        <Card className="legal-panel legal-panel--static border-0 shadow-none">
            <CardHeader>
                <CardTitle className="text-sm font-semibold">Attorney Performance</CardTitle>
            </CardHeader>
            <CardContent>
                <div className="rounded-md border border-[var(--color-border)] overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead style={{ backgroundColor: "var(--color-bg)" }}>
                            <tr>
                                <th className="h-12 px-4 font-medium align-middle" style={{ color: "var(--color-text-secondary)" }}>Attorney</th>
                                <th className="h-12 px-4 font-medium align-middle text-right" style={{ color: "var(--color-text-secondary)" }}>Billable Hours</th>
                                <th className="h-12 px-4 font-medium align-middle text-right" style={{ color: "var(--color-text-secondary)" }}>Billable Value</th>
                                <th className="h-12 px-4 font-medium align-middle text-right" style={{ color: "var(--color-text-secondary)" }}>Efficiency</th>
                            </tr>
                        </thead>
                        <tbody>
                            {metrics.map((attorney, index) => (
                                <tr key={index} className="border-b border-[var(--color-border)] transition-colors hover:bg-[var(--color-bg)]">
                                    <td className="p-2 align-middle">
                                        <div className="flex items-center gap-2">
                                            <Avatar className="h-8 w-8">
                                                <AvatarImage src={`https://api.dicebear.com/7.x/initials/svg?seed=${attorney.name}`} />
                                                <AvatarFallback><User className="h-4 w-4" /></AvatarFallback>
                                            </Avatar>
                                            <span className="font-medium" style={{ color: "var(--color-text-primary)" }}>{attorney.name}</span>
                                        </div>
                                    </td>
                                    <td className="p-2 align-middle text-right font-medium" style={{ color: "var(--color-text-primary)" }}>
                                        {attorney.hours.toFixed(1)}
                                    </td>
                                    <td className="p-2 align-middle text-right" style={{ color: "var(--color-text-primary)" }}>
                                        KES {attorney.value.toLocaleString()}
                                    </td>
                                    <td className="p-2 align-middle text-right" style={{ color: "var(--color-text-secondary)" }}>
                                        N/A
                                    </td>
                                </tr>
                            ))}
                            {metrics.length === 0 && (
                                <tr>
                                    <td colSpan={4} className="p-2 text-center" style={{ color: "var(--color-text-secondary)" }}>
                                        No data available
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </CardContent>
        </Card>
    );
}
