import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { DollarSign, FileText, TrendingUp, Clock, AlertCircle, CheckCircle, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { Id } from "@convex/_generated/dataModel";

interface ClientBillingProps {
    clientId: Id<"clients">;
}

export const ClientBilling = ({ clientId }: ClientBillingProps) => {
    const invoices = useQuery(api.invoices.listByClient, { clientId });
    const timeEntries = useQuery(api.timeEntries.list);
    const matters = useQuery(api.matters.getByClient, { clientId });

    // Calculate billing stats
    const totalBilled = invoices?.reduce((sum, inv) => sum + inv.total, 0) || 0;
    const totalPaid = invoices?.filter((inv) => inv.status === "paid").reduce((sum, inv) => sum + inv.total, 0) || 0;
    const outstandingBalance = totalBilled - totalPaid;
    const paidInvoices = invoices?.filter((inv) => inv.status === "paid").length || 0;
    const unpaidInvoices = invoices?.filter((inv) => inv.status === "pending" || inv.status === "overdue").length || 0;

    // Calculate unbilled time
    const clientMatterIds = new Set(matters?.map((m) => m._id) || []);
    const unbilledTime = timeEntries?.filter((entry) =>
        clientMatterIds.has(entry.matterId) && !entry.billed
    ) || [];
    const unbilledAmount = unbilledTime.reduce((sum, entry) =>
        sum + (entry.duration / 60) * entry.billableRate, 0
    );

    const getStatusColor = (status: string) => {
        switch (status) {
            case "paid":
                return "bg-green-100 text-green-700 dark:bg-green-950/30 dark:text-green-400";
            case "pending":
                return "bg-blue-100 text-blue-700 dark:bg-blue-950/30 dark:text-blue-400";
            case "overdue":
                return "bg-red-100 text-red-700 dark:bg-red-950/30 dark:text-red-400";
            default:
                return "bg-gray-100 text-gray-700 dark:bg-gray-950/30 dark:text-gray-400";
        }
    };

    const getStatusIcon = (status: string) => {
        switch (status) {
            case "paid":
                return <CheckCircle className="h-4 w-4" />;
            case "overdue":
                return <AlertCircle className="h-4 w-4" />;
            default:
                return <Clock className="h-4 w-4" />;
        }
    };

    return (
        <div className="space-y-2">
            {/* Billing Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2">
                <Card>
                    <CardContent className="p-2">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs text-muted-foreground">Total Billed</p>
                                <p className="text-2xl font-bold text-foreground">${totalBilled.toLocaleString()}</p>
                            </div>
                            <div className="h-10 w-10 rounded-lg bg-blue-100 dark:bg-blue-950/30 flex items-center justify-center">
                                <DollarSign className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="p-2">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs text-muted-foreground">Total Paid</p>
                                <p className="text-2xl font-bold text-green-600 dark:text-green-400">${totalPaid.toLocaleString()}</p>
                            </div>
                            <div className="h-10 w-10 rounded-lg bg-green-100 dark:bg-green-950/30 flex items-center justify-center">
                                <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="p-2">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs text-muted-foreground">Outstanding</p>
                                <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">${outstandingBalance.toLocaleString()}</p>
                            </div>
                            <div className="h-10 w-10 rounded-lg bg-amber-100 dark:bg-amber-950/30 flex items-center justify-center">
                                <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="p-2">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs text-muted-foreground">Unbilled Time</p>
                                <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">${unbilledAmount.toLocaleString()}</p>
                            </div>
                            <div className="h-10 w-10 rounded-lg bg-purple-100 dark:bg-purple-950/30 flex items-center justify-center">
                                <Clock className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Payment Progress */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Payment Progress</CardTitle>
                    <CardDescription>Overall payment completion rate</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">Paid: {paidInvoices} invoices</span>
                            <span className="font-medium">{totalBilled > 0 ? Math.round((totalPaid / totalBilled) * 100) : 0}%</span>
                        </div>
                        <Progress value={totalBilled > 0 ? (totalPaid / totalBilled) * 100 : 0} className="h-2" />
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>Unpaid: {unpaidInvoices} invoices</span>
                            <span>${outstandingBalance.toLocaleString()} remaining</span>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Invoices List */}
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle className="text-base">Invoices</CardTitle>
                            <CardDescription>All invoices for this client</CardDescription>
                        </div>
                        <Button size="sm" asChild>
                            <Link to={`/billing?tab=unbilled&clientId=${clientId}`}>
                                <Plus className="h-4 w-4 mr-2" />
                                Bill time
                            </Link>
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    {invoices === undefined ? (
                        <div className="text-center py-4 text-muted-foreground">Loading invoices...</div>
                    ) : invoices.length === 0 ? (
                        <div className="text-center py-4 text-muted-foreground">
                            <FileText className="h-12 w-12 mx-auto mb-3 opacity-20" />
                            <p>No invoices yet</p>
                            <p className="text-sm mt-1">Create your first invoice to get started</p>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {invoices.map((invoice) => (
                                <div key={invoice._id} className="p-2 rounded-lg border border-border/50 hover:bg-muted/30 transition-colors">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="flex items-start gap-2 flex-1">
                                            <div className={`h-10 w-10 rounded-lg ${getStatusColor(invoice.status)} flex items-center justify-center flex-shrink-0`}>
                                                {getStatusIcon(invoice.status)}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2">
                                                    <h4 className="font-medium text-sm text-foreground">Invoice #{invoice.invoiceNumber}</h4>
                                                    <Badge variant="outline" className={`text-[10px] capitalize ${getStatusColor(invoice.status)}`}>
                                                        {invoice.status}
                                                    </Badge>
                                                </div>
                                                <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                                                    <span>Issued: {format(new Date(invoice.issueDate), "MMM d, yyyy")}</span>
                                                    <span>·</span>
                                                    <span>Due: {format(new Date(invoice.dueDate), "MMM d, yyyy")}</span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="text-right flex-shrink-0">
                                            <p className="text-lg font-bold text-foreground">${invoice.total.toLocaleString()}</p>
                                            {invoice.status === "paid" && invoice.paidDate && (
                                                <p className="text-xs text-muted-foreground mt-1">
                                                    Paid {format(new Date(invoice.paidDate), "MMM d")}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Unbilled Time Entries */}
            {unbilledTime.length > 0 && (
                <Card>
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <div>
                                <CardTitle className="text-base">Unbilled Time Entries</CardTitle>
                                <CardDescription>{unbilledTime.length} entries totaling ${unbilledAmount.toLocaleString()}</CardDescription>
                            </div>
                            <Button size="sm" variant="outline" asChild>
                                <Link to={`/billing?tab=unbilled&clientId=${clientId}`}>
                                    Create Invoice
                                </Link>
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-2">
                            {unbilledTime.slice(0, 5).map((entry) => {
                                const matter = matters?.find((m) => m._id === entry.matterId);
                                return (
                                    <div key={entry._id} className="flex items-center justify-between p-2 rounded border border-border/50">
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium truncate">{entry.description}</p>
                                            <p className="text-xs text-muted-foreground">
                                                {matter?.title} · {format(new Date(entry.date), "MMM d, yyyy")}
                                            </p>
                                        </div>
                                        <div className="text-right flex-shrink-0 ml-4">
                                            <p className="text-sm font-medium">${((entry.duration / 60) * entry.billableRate).toFixed(2)}</p>
                                            <p className="text-xs text-muted-foreground">{(entry.duration / 60).toFixed(1)}h</p>
                                        </div>
                                    </div>
                                );
                            })}
                            {unbilledTime.length > 5 && (
                                <p className="text-xs text-muted-foreground text-center pt-2">
                                    +{unbilledTime.length - 5} more entries
                                </p>
                            )}
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
    );
};

export default ClientBilling;
