import { useMemo, useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/primitives";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Receipt, Mail, CheckCircle2, Search, DollarSign, Calendar, Loader2,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const PaymentReceiptsPage = () => {
  const { toast } = useToast();

  const payments = useQuery(api.payments.list);
  const clients = useQuery(api.clients.list);
  const invoices = useQuery(api.invoices.list);
  const generateReceipt = useMutation(api.payments.generateReceipt);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sending, setSending] = useState<Id<"payments"> | null>(null);

  const getClientName = (clientId: string) => {
    return clients?.find((c) => c._id === clientId)?.name || "Unknown";
  };

  const getClientEmail = (clientId: string) => {
    return clients?.find((c) => c._id === clientId)?.email;
  };

  const getInvoiceNumber = (invoiceId: string | undefined) => {
    if (!invoiceId) return null;
    return invoices?.find((inv) => inv._id === invoiceId)?.invoiceNumber || null;
  };

  const filtered = useMemo(() => {
    if (!payments || !clients) return [];
    return payments
      .filter((p) => {
        const statusMatch =
          statusFilter === "all" ||
          (statusFilter === "sent" && p.receiptSent) ||
          (statusFilter === "pending" && !p.receiptSent);
        const client = clients.find((c) => c._id === p.clientId);
        const clientName = client?.name || "";
        const searchMatch =
          !search ||
          clientName.toLowerCase().includes(search.toLowerCase()) ||
          p.reference?.toLowerCase().includes(search.toLowerCase());
        return statusMatch && searchMatch;
      })
      .sort((a, b) => b.paymentDate - a.paymentDate);
  }, [payments, clients, search, statusFilter]);

  const stats = useMemo(() => {
    if (!payments) return { total: 0, sent: 0, pending: 0, amount: 0, thisMonth: 0 };
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    return payments.reduce(
      (acc, p) => {
        acc.total++;
        if (p.receiptSent) acc.sent++;
        else acc.pending++;
        acc.amount += p.amount;
        if (p.paymentDate >= monthStart.getTime()) acc.thisMonth++;
        return acc;
      },
      { total: 0, sent: 0, pending: 0, amount: 0, thisMonth: 0 }
    );
  }, [payments]);

  const handleSend = async (paymentId: Id<"payments">) => {
    setSending(paymentId);
    try {
      await generateReceipt({ paymentId });
      toast({ title: "Receipt sent to client", description: "The receipt email is on its way." });
    } catch (error) {
      toast({ title: "Send failed", description: error instanceof Error ? error.message : "Unknown error", variant: "destructive" });
    } finally {
      setSending(null);
    }
  };

  return (
    <div className="space-y-2">
      <div>
        <h1 className="text-2xl font-bold">Payment Receipts</h1>
        <p className="text-muted-foreground">{stats.total} payment{stats.total !== 1 ? "s" : ""}</p>
      </div>

      <div className="grid gap-2 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Payments</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-muted-foreground" />
              <span className="text-2xl font-bold">{stats.total}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Receipts Sent</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-500" />
              <span className="text-2xl font-bold">{stats.sent}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Pending</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Mail className="h-5 w-5 text-amber-500" />
              <span className="text-2xl font-bold">{stats.pending}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">This Month</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-blue-500" />
              <span className="text-2xl font-bold">{stats.thisMonth}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row gap-2 items-start sm:items-center justify-between">
            <CardTitle>Payment Receipts</CardTitle>
            <div className="flex gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-36">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="sent">Sent</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {!payments ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              <p className="text-muted-foreground">Loading payments...</p>
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={Receipt}
              title={search || statusFilter !== "all" ? "No matching payments" : "No payments recorded yet"}
              description="Recorded payments and receipts will appear here."
            />
          ) : (
            <div className="overflow-x-auto border rounded-lg">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="text-left py-3 px-4 font-medium">Date</th>
                    <th className="text-left py-3 px-4 font-medium">Client</th>
                    <th className="text-left py-3 px-4 font-medium">Amount</th>
                    <th className="text-left py-3 px-4 font-medium">Method</th>
                    <th className="text-left py-3 px-4 font-medium">Invoice</th>
                    <th className="text-left py-3 px-4 font-medium">Status</th>
                    <th className="text-right py-3 px-4 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((p) => (
                    <tr key={p._id} className="border-b last:border-b-0 hover:bg-muted/30">
                      <td className="py-3 px-4">
                        {new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(p.paymentDate)}
                      </td>
                      <td className="py-3 px-4">
                        <div>
                          <p className="font-medium">{getClientName(p.clientId)}</p>
                          {getClientEmail(p.clientId) && (
                            <p className="text-xs text-muted-foreground">{getClientEmail(p.clientId)}</p>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-semibold text-green-400">
                        KES {p.amount.toLocaleString()}
                      </td>
                      <td className="py-3 px-4">
                        <span className="capitalize">{p.method.replace("_", " ")}</span>
                      </td>
                      <td className="py-3 px-4">
                        {getInvoiceNumber(p.invoiceId) || <span className="text-muted-foreground">-</span>}
                      </td>
                      <td className="py-3 px-4">
                        {p.receiptSent ? (
                          <Badge variant="outline" className="bg-green-950/30 text-green-400 border-green-800 gap-1">
                            <CheckCircle2 className="h-3 w-3" /> Sent
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="bg-amber-950/30 text-amber-400 border-amber-800 gap-1">
                            <Mail className="h-3 w-3" /> Pending
                          </Badge>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Button
                          size="sm"
                          onClick={() => handleSend(p._id)}
                          disabled={sending === p._id}
                        >
                          {sending === p._id ? (
                            <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                          ) : (
                            <Mail className="h-3 w-3 mr-1" />
                          )}
                          {p.receiptSent ? "Resend" : "Send"}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default PaymentReceiptsPage;
