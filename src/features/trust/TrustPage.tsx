import { useMemo, useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/use-toast";
import { Building2, Plus, ArrowUpRight, ArrowDownLeft, Scale, FileSpreadsheet, AlertCircle } from "lucide-react";
import { format } from "date-fns";
import type { Id } from "@convex/_generated/dataModel";
import type { Doc } from "@convex/_generated/dataModel";

const TrustPage = () => {
  const [activeTab, setActiveTab] = useState("overview");
  const summary = useQuery(api.trustAccounts.summary);
  const clients = useQuery(api.clients.list);
  const matters = useQuery(api.matters.listActive);
  const createAccount = useMutation(api.trustAccounts.create);
  const deposit = useMutation(api.trustAccounts.deposit);
  const withdraw = useMutation(api.trustAccounts.withdraw);
  const closeAccount = useMutation(api.trustAccounts.close);
  const startReconciliation = useMutation(api.trustAccounts.startReconciliation);
  const { toast } = useToast();

  const [newAccountOpen, setNewAccountOpen] = useState(false);
  const [transactionOpen, setTransactionOpen] = useState<"deposit" | "withdraw" | null>(null);
  const [reconcileOpen, setReconcileOpen] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<string>("");
  const selectedAccountData = useMemo(
    () => summary?.accounts?.find((a) => a._id === selectedAccount) ?? null,
    [summary, selectedAccount]
  );
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [reference, setReference] = useState("");
  const [statementBalance, setStatementBalance] = useState("");

  const [form, setForm] = useState({
    accountName: "", accountNumber: "", bankName: "",
    openingBalance: "", clientId: "", matterId: "", notes: "",
  });

  const handleCreateAccount = async () => {
    if (!form.clientId || !form.accountName) return;
    try {
      await createAccount({
        clientId: form.clientId as Id<"clients">,
        matterId: form.matterId ? (form.matterId as any) : undefined,
        accountName: form.accountName,
        accountNumber: form.accountNumber || undefined,
        bankName: form.bankName || undefined,
        openingBalance: Number(form.openingBalance) || 0,
        notes: form.notes || undefined,
      });
      toast({ title: "Trust account created" });
      setNewAccountOpen(false);
      setForm({ accountName: "", accountNumber: "", bankName: "", openingBalance: "", clientId: "", matterId: "", notes: "" });
    } catch (err: any) {
      toast({ title: "Error", description: err.message || "Failed to create account", variant: "destructive" });
    }
  };

  const handleTransaction = async () => {
    if (!selectedAccount || !amount || !description) return;
    try {
      if (transactionOpen === "deposit") {
        const clientId = selectedAccountData?.clientId;
        if (!clientId) { toast({ title: "Error", description: "Missing client", variant: "destructive" }); return; }
        await deposit({
          accountId: selectedAccount as Id<"trustAccounts">,
          clientId: clientId as Id<"clients">,
          matterId: selectedAccountData?.matterId as any,
          amount: Number(amount),
          description,
          reference: reference || undefined,
        });
        toast({ title: "Deposit recorded" });
      } else {
        const clientId = selectedAccountData?.clientId;
        if (!clientId) { toast({ title: "Error", description: "Missing client", variant: "destructive" }); return; }
        await withdraw({
          accountId: selectedAccount as Id<"trustAccounts">,
          clientId: clientId as Id<"clients">,
          matterId: selectedAccountData?.matterId as any,
          amount: Number(amount),
          description,
          reference: reference || undefined,
        });
        toast({ title: "Withdrawal recorded" });
      }
      setTransactionOpen(null);
      setAmount("");
      setDescription("");
      setReference("");
    } catch (err: any) {
      toast({ title: "Error", description: err.message || "Transaction failed", variant: "destructive" });
    }
  };

  const handleReconcile = async () => {
    if (!selectedAccount || !statementBalance) return;
    try {
      const result = await startReconciliation({
        accountId: selectedAccount as Id<"trustAccounts">,
        statementBalance: Number(statementBalance),
      });
      if (result?.status === "completed") {
        toast({ title: "Reconciliation completed", description: "Statement matches the ledger. All transactions marked reconciled." });
      } else {
        const diff = result?.difference ?? Number(statementBalance) - (selectedAccountData?.currentBalance ?? 0);
        toast({
          title: "Discrepancy found",
          description: `Off by KES ${Math.abs(diff).toLocaleString()}. Review recent transactions before retrying.`,
          variant: "destructive",
        });
      }
      setReconcileOpen(false);
      setStatementBalance("");
    } catch (err: any) {
      toast({ title: "Error", description: err.message || "Reconciliation failed", variant: "destructive" });
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">Trust Accounting</h1>
          <p className="text-muted-foreground">Manage client trust accounts and IOLTA compliance</p>
        </div>
        <Button onClick={() => setNewAccountOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          New Trust Account
        </Button>
      </div>

      {summary && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          <Card>
            <CardContent className="p-2 text-center">
              <div className="text-2xl font-bold">{summary.totalAccounts}</div>
              <div className="text-xs text-muted-foreground mt-1">Active Accounts</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-2 text-center">
              <div className="text-2xl font-bold">KES {summary.totalBalance.toLocaleString()}</div>
              <div className="text-xs text-muted-foreground mt-1">Total Trust Balance</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-2 text-center">
              <div className={`text-2xl font-bold ${summary.pendingReconciliation > 0 ? "text-amber-500" : "text-emerald-500"}`}>
                {summary.pendingReconciliation}
              </div>
              <div className="text-xs text-muted-foreground mt-1">Unreconciled</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-2 text-center">
              <div className="text-2xl font-bold text-emerald-500">{summary.accounts.filter((a) => a.currentBalance > 0).length}</div>
              <div className="text-xs text-muted-foreground mt-1">Funded Accounts</div>
            </CardContent>
          </Card>
        </div>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="overview" className="text-xs sm:text-sm">Accounts</TabsTrigger>
          <TabsTrigger value="transactions" className="text-xs sm:text-sm">Recent Transactions</TabsTrigger>
          <TabsTrigger value="reconciliation" className="text-xs sm:text-sm">Reconciliation</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4">
          <div className="space-y-2">
            {summary?.accounts.map((account) => {
              const client = clients?.find((c) => c._id === account.clientId);
              return (
                <Card key={account._id} className="hover:shadow-sm transition-shadow">
                  <CardContent className="p-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="h-9 w-9 rounded-lg bg-accent/10 flex items-center justify-center">
                          <Building2 className="h-4 w-4 text-accent" />
                        </div>
                        <div>
                          <p className="text-sm font-medium">{account.accountName}</p>
                          <p className="text-xs text-muted-foreground">
                            {client?.name} {account.bankName ? `\u00b7 ${account.bankName}` : ""}
                            {account.accountNumber ? `\u00b7 ${account.accountNumber}` : ""}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold">KES {account.currentBalance.toLocaleString()}</div>
                        <div className="text-xs text-muted-foreground">
                          Opened {format(account.createdAt, "MMM yyyy")}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2 mt-3 pt-3 border-t border-border">
                      <Button size="sm" variant="outline"
                        onClick={() => { setSelectedAccount(account._id); setTransactionOpen("deposit"); }}>
                        <ArrowDownLeft className="h-3.5 w-3.5 mr-1" />
                        Deposit
                      </Button>
                      <Button size="sm" variant="outline"
                        onClick={() => { setSelectedAccount(account._id); setTransactionOpen("withdraw"); }}>
                        <ArrowUpRight className="h-3.5 w-3.5 mr-1" />
                        Withdraw
                      </Button>
                      <Button size="sm" variant="outline"
                        onClick={() => { setSelectedAccount(account._id); setReconcileOpen(true); }}>
                        <Scale className="h-3.5 w-3.5 mr-1" />
                        Reconcile
                      </Button>
                      {account.currentBalance === 0 && account.status === "active" && (
                        <Button size="sm" variant="ghost" className="text-red-500"
                          onClick={async () => {
                            try {
                              await closeAccount({ id: account._id as Id<"trustAccounts"> });
                              toast({ title: "Account closed" });
                            } catch (err: any) {
                              toast({ title: "Error", description: err.message || "Failed to close account", variant: "destructive" });
                            }
                          }}>
                          Close
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
            {(!summary?.accounts || summary.accounts.length === 0) && (
              <Card>
                <CardContent className="p-8 text-center text-muted-foreground">
                  <Building2 className="h-8 w-8 mx-auto mb-3 opacity-50" />
                  <p>No trust accounts yet</p>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        <TabsContent value="transactions" className="mt-4">
          <Card>
            <CardContent className="p-2">
              {summary?.recentTransactions && summary.recentTransactions.length > 0 ? (
                <div className="space-y-2">
                  {summary.recentTransactions.map((tx) => (
                    <div key={tx._id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                      <div className="flex items-center gap-2">
                        {tx.type === "deposit" ? (
                          <ArrowDownLeft className="h-4 w-4 text-emerald-500" />
                        ) : (
                          <ArrowUpRight className="h-4 w-4 text-red-500" />
                        )}
                        <div>
                          <p className="text-sm">{tx.description}</p>
                          <p className="text-xs text-muted-foreground">
                            {format(tx.transactionDate, "MMM d, yyyy h:mm a")}
                            {tx.reconciled ? " \u00b7 Reconciled" : " \u00b7 Pending"}
                          </p>
                        </div>
                      </div>
                      <div className={`text-sm font-medium ${tx.type === "deposit" ? "text-emerald-500" : "text-red-500"}`}>
                        {tx.type === "deposit" ? "+" : "-"}KES {tx.amount.toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-4">No transactions yet</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="reconciliation" className="mt-4">
          <Card>
            <CardContent className="p-2 text-center text-muted-foreground">
              <Scale className="h-8 w-8 mx-auto mb-3 opacity-50" />
              <p className="mb-4">Select an account and click "Reconcile" to start 3-way reconciliation</p>
              {summary && summary.accounts.length > 0 && (
                <div className="max-w-sm mx-auto space-y-2">
                  <Select value={selectedAccount} onValueChange={setSelectedAccount}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select account" />
                    </SelectTrigger>
                    <SelectContent>
                      {summary.accounts.map((a) => (
                        <SelectItem key={a._id} value={a._id}>{a.accountName}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    variant="outline"
                    className="w-full"
                    disabled={!selectedAccount}
                    onClick={() => setReconcileOpen(true)}
                  >
                    <Scale className="h-4 w-4 mr-2" />
                    Start Reconciliation
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* New Account Dialog */}
      <Dialog open={newAccountOpen} onOpenChange={setNewAccountOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New Trust Account</DialogTitle>
            <DialogDescription>Create a client trust account for IOLTA compliance.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <div className="space-y-2">
              <Label>Client</Label>
              <Select value={form.clientId} onValueChange={(v) => setForm({ ...form, clientId: v })}>
                <SelectTrigger><SelectValue placeholder="Select client" /></SelectTrigger>
                <SelectContent>
                  {(clients || []).map((c) => (
                    <SelectItem key={c._id} value={c._id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Account Name</Label>
              <Input value={form.accountName} onChange={(e) => setForm({ ...form, accountName: e.target.value })} placeholder="e.g. John Doe Trust Account" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-2">
                <Label>Bank Name</Label>
                <Input value={form.bankName} onChange={(e) => setForm({ ...form, bankName: e.target.value })} placeholder="Optional" />
              </div>
              <div className="space-y-2">
                <Label>Account Number</Label>
                <Input value={form.accountNumber} onChange={(e) => setForm({ ...form, accountNumber: e.target.value })} placeholder="Optional" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Opening Balance (KES)</Label>
              <Input value={form.openingBalance} onChange={(e) => setForm({ ...form, openingBalance: e.target.value })} placeholder="0" type="number" />
            </div>
            <div className="space-y-2">
              <Label>Related Matter (optional)</Label>
              <Select value={form.matterId} onValueChange={(v) => setForm({ ...form, matterId: v })}>
                <SelectTrigger><SelectValue placeholder="Select matter" /></SelectTrigger>
                <SelectContent>
                  {(matters || []).map((m) => (
                    <SelectItem key={m._id} value={m._id}>{m.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNewAccountOpen(false)}>Cancel</Button>
            <Button onClick={handleCreateAccount} disabled={!form.clientId || !form.accountName}>Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Deposit/Withdraw Dialog */}
      <Dialog open={transactionOpen !== null} onOpenChange={(o) => { if (!o) setTransactionOpen(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{transactionOpen === "deposit" ? "Record Deposit" : "Record Withdrawal"}</DialogTitle>
            <DialogDescription>
              {transactionOpen === "deposit" ? "Add funds to this trust account." : "Withdraw funds from this trust account."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <div className="space-y-2">
              <Label>Amount (KES)</Label>
              <Input value={amount} onChange={(e) => setAmount(e.target.value)} type="number" placeholder="0" />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. Client retainer deposit" />
            </div>
            <div className="space-y-2">
              <Label>Reference (optional)</Label>
              <Input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="e.g. M-Pesa ref or cheque no." />
            </div>
            {selectedAccountData && (
              <p className="text-xs text-muted-foreground">
                Current balance: KES {selectedAccountData.currentBalance.toLocaleString()}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTransactionOpen(null)}>Cancel</Button>
            <Button onClick={handleTransaction} disabled={!amount || !description}>
              {transactionOpen === "deposit" ? "Record Deposit" : "Record Withdrawal"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reconciliation Dialog */}
      <Dialog open={reconcileOpen} onOpenChange={setReconcileOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Account Reconciliation</DialogTitle>
            <DialogDescription>Enter the bank statement balance to reconcile.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <div className="space-y-2">
              <Label>Bank Statement Balance (KES)</Label>
              <Input value={statementBalance} onChange={(e) => setStatementBalance(e.target.value)} type="number" placeholder="0" />
            </div>
            {selectedAccountData && (
              <div className="p-2 bg-muted rounded-lg space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Ledger Balance:</span>
                  <span className="font-medium">KES {selectedAccountData.currentBalance.toLocaleString()}</span>
                </div>
                {statementBalance && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Difference:</span>
                    <span className={`font-medium ${Number(statementBalance) - selectedAccountData.currentBalance === 0 ? "text-emerald-500" : "text-red-500"}`}>
                      KES {(Number(statementBalance) - selectedAccountData.currentBalance).toLocaleString()}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReconcileOpen(false)}>Cancel</Button>
            <Button onClick={handleReconcile} disabled={!statementBalance}>Complete Reconciliation</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TrustPage;
