import { useMemo, useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Clock, AlertCircle, CheckCircle2, Send, Search, Mail, Loader2,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const PaymentRemindersPage = () => {
  const { toast } = useToast();
  const remindableInvoices = useQuery(api.invoiceReminders.getRemindableInvoices);
  const settings = useQuery(api.settings.get);
  const reminderStats = useQuery(api.paymentReminders.getReminderStats);

  const sendReminder = useMutation(api.invoices.sendPaymentReminder);
  const bulkSendReminders = useMutation(api.paymentReminders.bulkSendReminders);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [sending, setSending] = useState(false);

  const filtered = useMemo(() => {
    if (!remindableInvoices) return [];
    return remindableInvoices.filter((inv) => {
      const statusMatch =
        statusFilter === "all" ||
        (statusFilter === "overdue" && inv.isOverdue) ||
        (statusFilter === "due_soon" && !inv.isOverdue && inv.daysUntilDue <= 7);
      const searchMatch =
        !search ||
        inv.invoiceNumber.toLowerCase().includes(search.toLowerCase()) ||
        inv.clientName.toLowerCase().includes(search.toLowerCase());
      return statusMatch && searchMatch;
    });
  }, [remindableInvoices, statusFilter, search]);

  const stats = useMemo(() => {
    if (!remindableInvoices) return { total: 0, overdue: 0, dueSoon: 0, due3Days: 0 };
    return remindableInvoices.reduce(
      (acc, inv) => {
        acc.total++;
        if (inv.isOverdue) acc.overdue++;
        else if (inv.daysUntilDue <= 3) acc.due3Days++;
        else if (inv.daysUntilDue <= 7) acc.dueSoon++;
        return acc;
      },
      { total: 0, overdue: 0, dueSoon: 0, due3Days: 0 }
    );
  }, [remindableInvoices]);

  const toggleInvoice = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) { next.delete(id); } else { next.add(id); }
    setSelected(next);
  };

  const toggleAll = () => {
    if (selected.size === filtered.length) setSelected(new Set());
    else setSelected(new Set(filtered.map((inv) => inv._id)));
  };

  const handleBulkSend = async () => {
    if (selected.size === 0) {
      toast({ title: "No selection", description: "Select invoices to send reminders.", variant: "destructive" });
      return;
    }
    setSending(true);
    try {
      const result = await bulkSendReminders({ invoiceIds: Array.from(selected) as Id<"invoices">[] });
      setSelected(new Set());
      toast({ title: "Reminders sent", description: `${result.success} sent${result.failed > 0 ? `, ${result.failed} failed` : ""}` });
    } catch (error) {
      console.error("Bulk send failed:", error);
      toast({ title: "Bulk send failed", variant: "destructive" });
    } finally {
      setSending(false);
    }
  };

  const handleSend = async (invoiceId: Id<"invoices">) => {
    try {
      await sendReminder({ invoiceId });
      toast({ title: "Reminder sent", description: "The reminder email is on its way to the client." });
    } catch (error) {
      toast({ title: "Send failed", description: error instanceof Error ? error.message : "Unknown error", variant: "destructive" });
    }
  };

  return (
    <div className="space-y-2">
      <div>
        <h1 className="text-2xl font-bold">Payment Reminders</h1>
        <p className="text-muted-foreground">{stats.total} unpaid invoice{stats.total !== 1 ? "s" : ""}</p>
      </div>

      {settings?.invoiceReminders === false && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Automated Reminders Disabled</AlertTitle>
          <AlertDescription>
            Enable automatic reminders in Settings → Billing for invoices due in 3 days or overdue.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-2 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Unpaid Invoices</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Mail className="h-5 w-5 text-muted-foreground" />
              <span className="text-2xl font-bold">{stats.total}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Overdue</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-red-500" />
              <span className="text-2xl font-bold">{stats.overdue}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Due in 3 Days</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-amber-500" />
              <span className="text-2xl font-bold">{stats.due3Days}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Sent (30d)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Send className="h-5 w-5 text-blue-500" />
              <span className="text-2xl font-bold">{reminderStats?.last30Days ?? 0}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row gap-2 items-start sm:items-center justify-between">
            <div>
              <CardTitle>Unpaid Invoices</CardTitle>
              <CardDescription>Send payment reminders to clients</CardDescription>
            </div>
            <div className="flex gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-56">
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
                  <SelectItem value="overdue">Overdue</SelectItem>
                  <SelectItem value="due_soon">Due Soon</SelectItem>
                </SelectContent>
              </Select>
              {selected.size > 0 && (
                <Button onClick={handleBulkSend} disabled={sending}>
                  {sending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
                  Send {selected.size}
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {!remindableInvoices ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              <p className="text-muted-foreground">Loading invoices...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-4">
              <CheckCircle2 className="h-12 w-12 mx-auto mb-3 text-green-500 opacity-50" />
              <p className="text-muted-foreground">
                {search || statusFilter !== "all" ? "No matching invoices" : "All invoices are paid!"}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto border rounded-lg">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="w-10 py-3 px-4">
                      <input type="checkbox" checked={selected.size === filtered.length && filtered.length > 0} onChange={toggleAll} className="rounded" />
                    </th>
                    <th className="text-left py-3 px-4 font-medium">Invoice</th>
                    <th className="text-left py-3 px-4 font-medium">Client</th>
                    <th className="text-left py-3 px-4 font-medium">Amount</th>
                    <th className="text-left py-3 px-4 font-medium">Due Date</th>
                    <th className="text-left py-3 px-4 font-medium">Status</th>
                    <th className="text-right py-3 px-4 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((inv) => (
                    <tr key={inv._id} className="border-b last:border-b-0 hover:bg-muted/30">
                      <td className="py-3 px-4">
                        <input type="checkbox" checked={selected.has(inv._id)} onChange={() => toggleInvoice(inv._id)} className="rounded" />
                      </td>
                      <td className="py-3 px-4 font-medium">{inv.invoiceNumber}</td>
                      <td className="py-3 px-4">{inv.clientName}</td>
                      <td className="py-3 px-4 font-semibold">KES {inv.total.toLocaleString()}</td>
                      <td className="py-3 px-4">
                        {new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(inv.dueDate)}
                      </td>
                      <td className="py-3 px-4">
                        {inv.isOverdue ? (
                          <Badge variant="outline" className="bg-red-950/30 text-red-400 border-red-800 gap-1">
                            <AlertCircle className="h-3 w-3" />
                            {inv.daysOverdue}d overdue
                          </Badge>
                        ) : inv.daysUntilDue <= 3 ? (
                          <Badge variant="outline" className="bg-amber-950/30 text-amber-400 border-amber-800 gap-1">
                            <Clock className="h-3 w-3" />
                            {inv.daysUntilDue}d
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="bg-blue-950/30 text-blue-400 border-blue-800 gap-1">
                            <Clock className="h-3 w-3" />
                            {inv.daysUntilDue}d
                          </Badge>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Button size="sm" onClick={() => handleSend(inv._id)}>
                          <Send className="h-3 w-3 mr-1" />
                          Send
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

export default PaymentRemindersPage;
