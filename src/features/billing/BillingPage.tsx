import { useState, useMemo, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Repeat, Receipt } from "lucide-react";
import { motion, MotionConfig, type Variants } from "framer-motion";
import { toast } from "@/components/ui/sonner";
import { useBillingData } from "./hooks/useBillingData";
import { LegalPageShell } from "@/components/layout/LegalPageShell";
import { BillingOverview, type AgingBucket } from "./components/BillingOverview";
import { UnbilledTimeTab } from "./components/UnbilledTimeTab";
import { InvoicesTab } from "./components/InvoicesTab";
import { PaymentsTab } from "./components/PaymentsTab";
import { RecurringTab } from "./components/RecurringTab";
import { RecordPaymentDialog } from "./components/RecordPaymentDialog";
import { RecurringInvoiceDialog } from "./components/RecurringInvoiceDialog";
import { PaymentReminderDialog } from "./components/PaymentReminderDialog";
import type { Doc, Id } from "@convex/_generated/dataModel";

const BILLING_TABS = ["overview", "invoices", "payments", "recurring", "unbilled"] as const;
type BillingTab = (typeof BILLING_TABS)[number];

const containerVariants: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.08, delayChildren: 0.05 },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.21, 0.47, 0.32, 0.98] },
  },
};

function parseBillingTab(tab: string | null): BillingTab {
  if (tab && BILLING_TABS.includes(tab as BillingTab)) {
    return tab as BillingTab;
  }
  return "overview";
}

const BillingPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = parseBillingTab(searchParams.get("tab"));
  const clientFilterId = searchParams.get("clientId");
  const bucketFilterParam = searchParams.get("aging");
  const bucketFilter =
    bucketFilterParam === "current" ||
    bucketFilterParam === "31-60" ||
    bucketFilterParam === "61-90" ||
    bucketFilterParam === "90+"
      ? (bucketFilterParam as AgingBucket)
      : null;

  const setActiveTab = useCallback(
    (tab: BillingTab) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (tab === "overview") {
            next.delete("tab");
          } else {
            next.set("tab", tab);
          }
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const openBucket = useCallback(
    (bucket: AgingBucket) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.set("tab", "invoices");
          next.set("aging", bucket);
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const clearBucket = useCallback(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete("aging");
        return next;
      },
      { replace: true }
    );
  }, [setSearchParams]);

  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [recurringDialogOpen, setRecurringDialogOpen] = useState(false);
  const [reminderDialogOpen, setReminderDialogOpen] = useState(false);
  const [selectedInvoiceForReminder, setSelectedInvoiceForReminder] =
    useState<Doc<"invoices"> | null>(null);

  const {
    clients,
    matters,
    unbilledEntries,
    invoices,
    payments,
    paymentMethods,
    getClientName,
    getMatterTitle,
    getClientById,
    handleCreateInvoice,
    handleSendInvoice,
    handleUpdatePaymentMethods,
    handleMarkPaid,
    handleRecordPayment,
    handleSendReceipt,
    handleSendPaymentReminder,
    handleCreateRecurringInvoice,
  } = useBillingData();

  const trustSummary = useQuery(api.trustAccounts.summary);

  const unbilledTotal = useMemo(() => {
    return (
      unbilledEntries?.reduce((sum, e) => sum + (e.duration / 60) * e.billableRate, 0) || 0
    );
  }, [unbilledEntries]);

  const handleCreateInvoiceFromTime = async (selectedIds: string[], total: number) => {
    if (!clients || !unbilledEntries || selectedIds.length === 0) return;

    const entries = unbilledEntries.filter((e) => selectedIds.includes(e._id));
    const firstEntry = entries[0];
    if (!firstEntry) return;
    const matter = matters?.find((m) => m._id === firstEntry.matterId);
    const clientId = matter?.clientId;

    if (!clientId) {
      toast.error("Could not determine client for selected time entries");
      return;
    }

    const lineItems = entries.map((e) => ({
      description: `${getMatterTitle(e.matterId)} - ${e.description}`,
      quantity: e.duration / 60,
      rate: e.billableRate,
      amount: (e.duration / 60) * e.billableRate,
    }));

    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 30);

    await handleCreateInvoice({
      clientId: clientId as Id<"clients">,
      dueDate: dueDate.getTime(),
      lineItems,
      subtotal: total,
      total,
      selectedEntryIds: selectedIds,
    });

    setActiveTab("invoices");
  };

  const handleSendReminder = (invoice: Doc<"invoices">) => {
    setSelectedInvoiceForReminder(invoice);
    setReminderDialogOpen(true);
  };

  const handleMarkPaidWithToast = async (id: Doc<"invoices">["_id"]) => {
    try {
      await handleMarkPaid(id);
    } catch {
      /* handled in hook */
    }
  };

  return (
    <LegalPageShell
      className="legal-emerald"
      title="Billing"
      description="Receivables, collections, and billing cadence at a glance"
      icon={Receipt}
      headerActions={
        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          <Button variant="outline" onClick={() => setActiveTab("unbilled")} className="w-full sm:w-auto">
            Bill time
          </Button>
          <Button variant="outline" onClick={() => setRecurringDialogOpen(true)} className="w-full sm:w-auto">
            <Repeat className="h-4 w-4 mr-2" />
            Recurring
          </Button>
          <Button onClick={() => setPaymentDialogOpen(true)} className="legal-btn-primary border-0 w-full sm:w-auto">
            Record payment
          </Button>
        </div>
      }
    >
      <MotionConfig reducedMotion="user">
        <motion.div variants={containerVariants} initial="hidden" animate="show">
          <motion.div variants={itemVariants}>
            <Tabs value={activeTab} onValueChange={(t) => setActiveTab(t as BillingTab)}>
              <TabsList className="grid w-full grid-cols-5">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="unbilled">Bill time</TabsTrigger>
                <TabsTrigger value="invoices">Invoices</TabsTrigger>
                <TabsTrigger value="payments">Payments</TabsTrigger>
                <TabsTrigger value="recurring">Recurring</TabsTrigger>
              </TabsList>

              <div className="mt-4">
                <TabsContent value="overview" asChild>
                  <motion.div variants={itemVariants}>
                    <BillingOverview
                      invoices={invoices || []}
                      payments={payments || []}
                      unbilledTotal={unbilledTotal}
                      unbilledCount={unbilledEntries?.length || 0}
                      trustBalance={trustSummary?.totalBalance ?? 0}
                      getClientName={getClientName}
                      onMarkPaid={handleMarkPaidWithToast}
                      onSendReminder={handleSendReminder}
                      onOpenBucket={openBucket}
                    />
                  </motion.div>
                </TabsContent>

                <TabsContent value="unbilled" asChild>
                  <motion.div variants={itemVariants}>
                    <UnbilledTimeTab
                      key={clientFilterId ?? "all"}
                      entries={unbilledEntries || []}
                      clients={clients || []}
                      matters={matters || []}
                      getClientName={getClientName}
                      getMatterTitle={getMatterTitle}
                      onCreateInvoice={handleCreateInvoiceFromTime}
                      initialClientId={clientFilterId}
                    />
                  </motion.div>
                </TabsContent>

                <TabsContent value="invoices" asChild>
                  <motion.div variants={itemVariants}>
                    <InvoicesTab
                      invoices={invoices || []}
                      paymentMethods={paymentMethods || []}
                      getClientName={getClientName}
                      getClientById={getClientById}
                      onSendInvoice={handleSendInvoice}
                      onUpdatePaymentMethods={handleUpdatePaymentMethods}
                      onMarkPaid={handleMarkPaid}
                      onSendReminder={handleSendReminder}
                      bucketFilter={bucketFilter}
                      onClearBucketFilter={clearBucket}
                    />
                  </motion.div>
                </TabsContent>

                <TabsContent value="payments" asChild>
                  <motion.div variants={itemVariants}>
                    <PaymentsTab
                      payments={payments || []}
                      getClientName={getClientName}
                      getClientById={getClientById}
                      onSendReceipt={handleSendReceipt}
                      onRecordPayment={() => setPaymentDialogOpen(true)}
                    />
                  </motion.div>
                </TabsContent>

                <TabsContent value="recurring" asChild>
                  <motion.div variants={itemVariants}>
                    <RecurringTab />
                  </motion.div>
                </TabsContent>
              </div>
            </Tabs>
          </motion.div>
        </motion.div>
      </MotionConfig>

      <RecordPaymentDialog
        isOpen={paymentDialogOpen}
        onClose={() => setPaymentDialogOpen(false)}
        clients={clients || []}
        invoices={invoices || []}
        getClientName={getClientName}
        onSubmit={handleRecordPayment}
      />

      <RecurringInvoiceDialog
        isOpen={recurringDialogOpen}
        onClose={() => setRecurringDialogOpen(false)}
        clients={clients || []}
        onSubmit={handleCreateRecurringInvoice}
      />

      {selectedInvoiceForReminder && (
        <PaymentReminderDialog
          isOpen={reminderDialogOpen}
          onClose={() => {
            setReminderDialogOpen(false);
            setSelectedInvoiceForReminder(null);
          }}
          invoiceNumber={selectedInvoiceForReminder.invoiceNumber}
          clientName={getClientName(selectedInvoiceForReminder.clientId)}
          amount={selectedInvoiceForReminder.total}
          dueDate={selectedInvoiceForReminder.dueDate}
          invoiceId={selectedInvoiceForReminder._id}
          onSend={handleSendPaymentReminder}
        />
      )}
    </LegalPageShell>
  );
};

export default BillingPage;
