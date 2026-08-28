import { useQuery, useMutation } from "convex/react";
import { api } from "@convex/_generated/api";
import { useToast } from "@/hooks/use-toast";
import { useActivityLogger } from "@/hooks/useActivityLogger";
import { Id } from "@convex/_generated/dataModel";

export const useBillingData = () => {
  const { toast } = useToast();
  const { logCreate, logUpdate, logAction } = useActivityLogger("Billing");

  // Queries
  const clients = useQuery(api.clients.list);
  const matters = useQuery(api.matters.getAll);
  const unbilledEntries = useQuery(api.timeEntries.getUnbilled);
  const invoices = useQuery(api.invoices.list);
  const invoiceTotals = useQuery(api.invoices.getTotals);
  const payments = useQuery(api.payments.list);
  const paymentMethods = useQuery(api.paymentMethods.listPaymentMethods);

  // Mutations
  const createInvoice = useMutation(api.invoices.create);
  const updateTimeEntry = useMutation(api.timeEntries.update);
  const sendInvoiceEmail = useMutation(api.invoices.sendInvoiceEmail);
  const updatePaymentMethods = useMutation(api.invoices.updatePaymentMethods);
  const sendPaymentReminder = useMutation(api.invoices.sendPaymentReminder);
  const markPaid = useMutation(api.invoices.markPaid);
  const recordPayment = useMutation(api.payments.recordPayment);
  const generateReceipt = useMutation(api.payments.generateReceipt);
  const createRecurringInvoice = useMutation(api.invoices.createRecurring);

  // Helper functions
  const getClientName = (clientId: string) => 
    clients?.find((c) => c._id === clientId)?.name || "Unknown Client";

  const getMatterTitle = (matterId: string) => 
    matters?.find((m) => m._id === matterId)?.title || "Unknown Matter";

  const getClientById = (clientId: string) =>
    clients?.find((c) => c._id === clientId);

  // Invoice operations
  const handleCreateInvoice = async (data: {
    clientId: Id<"clients">;
    dueDate: number;
    lineItems: Array<{
      description: string;
      quantity: number;
      rate: number;
      amount: number;
    }>;
    subtotal: number;
    total: number;
    selectedEntryIds: string[];
  }) => {
    try {
      const invoiceNumber = `INV-${new Date().getFullYear()}-${((invoices?.length || 0) + 1).toString().padStart(4, "0")}`;

      // If every selected entry belongs to the same matter, stamp it on the
      // invoice so matter-level revenue reporting stays accurate.
      const selectedEntries = (unbilledEntries ?? []).filter((e) =>
        data.selectedEntryIds.includes(e._id)
      );
      const entryMatterIds = new Set(
        selectedEntries.map((e) => e.matterId).filter(Boolean) as Id<"matters">[]
      );
      const commonMatterId =
        entryMatterIds.size === 1 ? [...entryMatterIds][0] : undefined;

      const invoiceId = await createInvoice({
        clientId: data.clientId,
        matterId: commonMatterId,
        invoiceNumber,
        date: Date.now(),
        dueDate: data.dueDate,
        lineItems: data.lineItems,
        subtotal: data.subtotal,
        total: data.total,
      });

      // Mark time entries as billed and link them to the invoice.
      for (const id of data.selectedEntryIds) {
        await updateTimeEntry({
          id: id as Id<"timeEntries">,
          billed: true,
          invoiceId,
        });
      }

      logCreate("invoice", invoiceId, invoiceNumber);
      toast({
        title: "Invoice Created",
        description: `Invoice ${invoiceNumber} has been created successfully.`,
      });

      return invoiceId;
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create invoice.",
        variant: "destructive",
      });
      throw error;
    }
  };

  const handleSendInvoice = async (id: Id<"invoices">, _paymentMethodIds: Id<"paymentMethods">[]) => {
    try {
      await sendInvoiceEmail({ id });
      logAction("Sent invoice via email", { invoiceId: id });
      toast({
        title: "Invoice Sent",
        description: "Invoice has been emailed to the client with payment instructions.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to send invoice.",
        variant: "destructive",
      });
      throw error;
    }
  };

  const handleUpdatePaymentMethods = async (id: Id<"invoices">, paymentMethodIds: Id<"paymentMethods">[]) => {
    try {
      await updatePaymentMethods({ id, paymentMethodIds });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update payment methods.",
        variant: "destructive",
      });
      throw error;
    }
  };

  const handleMarkPaid = async (id: Id<"invoices">, paidDate?: number) => {
    try {
      await markPaid({ id, paidDate: paidDate || Date.now() });
      logUpdate("invoice", id, "Invoice");
      toast({
        title: "Invoice Updated",
        description: "Invoice has been marked as paid.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update invoice.",
        variant: "destructive",
      });
      throw error;
    }
  };

  // Payment operations
  const handleRecordPayment = async (data: {
    clientId: Id<"clients">;
    amount: number;
    method: string;
    reference?: string;
    invoiceId?: Id<"invoices">;
  }) => {
    try {
      const paymentId = await recordPayment(data);
      logCreate("payment", paymentId, `Payment ${data.amount}`);
      toast({
        title: "Payment Recorded",
        description: `Payment of KES ${data.amount.toLocaleString()} has been recorded.`,
      });
      return paymentId;
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to record payment.",
        variant: "destructive",
      });
      throw error;
    }
  };

  const handleSendReceipt = async (paymentId: Id<"payments">) => {
    try {
      await generateReceipt({ paymentId });
      toast({
        title: "Receipt Sent",
        description: "Payment receipt has been emailed to the client.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to send receipt.",
        variant: "destructive",
      });
      throw error;
    }
  };

  const handleSendPaymentReminder = async (invoiceId: Id<"invoices">, customMessage?: string) => {
    try {
      await sendPaymentReminder({ invoiceId, customMessage });
      logAction("Sent payment reminder", { invoiceId });
      toast({
        title: "Reminder Sent",
        description: "Payment reminder has been emailed to the client.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to send reminder.",
        variant: "destructive",
      });
      throw error;
    }
  };

  const handleCreateRecurringInvoice = async (data: {
    clientId: Id<"clients">;
    description: string;
    amount: number;
    frequency: string;
    startDate: number;
    endDate?: number;
    dayOfMonth?: number;
  }) => {
    try {
      const id = await createRecurringInvoice(data);
      logCreate("recurring_invoice", id, `Recurring ${data.frequency}`);
      toast({
        title: "Recurring Invoice Created",
        description: `Invoices will be generated automatically ${data.frequency}.`,
      });
      return id;
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create recurring invoice.",
        variant: "destructive",
      });
      throw error;
    }
  };

  return {
    // Data
    clients,
    matters,
    unbilledEntries,
    invoices,
    invoiceTotals,
    payments,
    paymentMethods,
    
    // Helpers
    getClientName,
    getMatterTitle,
    getClientById,
    
    // Operations
    handleCreateInvoice,
    handleSendInvoice,
    handleUpdatePaymentMethods,
    handleMarkPaid,
    handleRecordPayment,
    handleSendReceipt,
    handleSendPaymentReminder,
    handleCreateRecurringInvoice,
  };
};
