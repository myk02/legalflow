import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { Id } from "@convex/_generated/dataModel";

interface InvoiceLineItem {
  description: string;
  quantity: number;
  rate: number;
  amount: number;
}

interface ReminderInvoice {
  _id: Id<"invoices">;
  invoiceNumber: string;
  clientName: string;
  clientFirstName?: string;
  clientEmail?: string;
  date?: number;
  issueDate?: number;
  dueDate: number;
  total: number;
  lineItems?: InvoiceLineItem[];
}

interface ReminderSettings {
  firmName?: string;
  firmEmail?: string;
  firmPhone?: string;
  firmAddress?: string;
  currency?: string;
  bankName?: string;
  bankAccountNumber?: string;
  bankRoutingNumber?: string;
}

interface ReminderPreviewDialogProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: ReminderInvoice | null;
  settings: ReminderSettings | null | undefined;
}

export const ReminderPreviewDialog = ({
  isOpen,
  onClose,
  invoice,
  settings,
}: ReminderPreviewDialogProps) => {
  if (!invoice) return null;

  const now = Date.now();
  const daysUntilDue = Math.ceil((invoice.dueDate - now) / (1000 * 60 * 60 * 24));
  const isOverdue = daysUntilDue < 0;
  const daysOverdue = Math.abs(daysUntilDue);

  const clientFirstName = invoice.clientFirstName || invoice.clientName.split(" ")[0];
  const firmName = settings?.firmName || "Your Law Firm";
  const firmEmail = settings?.firmEmail || "billing@lawfirm.com";
  const firmPhone = settings?.firmPhone || "(555) 123-4567";
  const currency = settings?.currency || "KES";

  const formatCurrency = (amount: number) => {
    return `${currency} ${amount.toLocaleString()}`;
  };

  const invoiceDate = new Date(invoice.date || invoice.issueDate).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const dueDate = new Date(invoice.dueDate).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-[90vw] sm:max-w-[700px] max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            ?? Email Preview - Invoice #{invoice.invoiceNumber}
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="h-[70vh] pr-4">
          <div className="space-y-2">
            {/* Email Header Info */}
            <div className="border-b pb-3">
              <p className="text-sm text-muted-foreground">
                <strong>To:</strong> {invoice.clientEmail || invoice.clientName}
              </p>
              <p className="text-sm text-muted-foreground">
                <strong>Subject:</strong> Payment Reminder - Invoice #{invoice.invoiceNumber} Due {dueDate}
              </p>
            </div>

            {/* Email Content Preview */}
            <div className="border rounded-lg p-2 bg-gradient-to-br from-purple-50 to-blue-50 dark:from-purple-950/20 dark:to-blue-950/20">
              {/* Header Section */}
              <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white p-2 rounded-t-lg text-center mb-6">
                <h1 className="text-2xl font-bold">
                  {isOverdue ? "?? Payment Overdue" : "? Payment Reminder"}
                </h1>
                <p className="mt-2 opacity-95">{firmName}</p>
              </div>

              {/* Greeting */}
              <div className="bg-white dark:bg-gray-900 rounded-lg p-2 space-y-2">
                <p className="text-gray-700 dark:text-gray-300">Dear {clientFirstName},</p>

                {/* Status Message */}
                {isOverdue ? (
                  <div className="bg-red-50 dark:bg-red-950/30 border-l-4 border-red-500 p-2 rounded">
                    <p className="font-semibold text-red-900 dark:text-red-200">
                      ?? This invoice is {daysOverdue} day{daysOverdue !== 1 ? "s" : ""} overdue
                    </p>
                    <p className="text-sm text-red-800 dark:text-red-300 mt-2">
                      Please submit payment as soon as possible to avoid late fees.
                    </p>
                  </div>
                ) : (
                  <div className="bg-blue-50 dark:bg-blue-950/30 border-l-4 border-blue-500 p-2 rounded">
                    <p className="font-semibold text-blue-900 dark:text-blue-200">
                      ? This invoice is due in {daysUntilDue} day{daysUntilDue !== 1 ? "s" : ""}
                    </p>
                    <p className="text-sm text-blue-800 dark:text-blue-300 mt-2">
                      Please arrange payment to avoid any delays.
                    </p>
                  </div>
                )}

                {/* Invoice Summary */}
                <div className="bg-gray-50 dark:bg-gray-800 border-2 border-blue-500 rounded-lg p-2">
                  <h3 className="font-semibold text-lg mb-4">Invoice Summary</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-500">Invoice Number:</span>
                      <span className="font-semibold">{invoice.invoiceNumber}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-500">Invoice Date:</span>
                      <span className="font-semibold">{invoiceDate}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-500">Due Date:</span>
                      <span className={`font-semibold ${isOverdue ? "text-red-600" : ""}`}>
                        {dueDate}
                      </span>
                    </div>
                    <div className="border-t-2 border-blue-500 pt-2 mt-2">
                      <div className="flex justify-between items-center">
                        <span className="text-lg font-bold">Amount Due:</span>
                        <span className={`text-2xl font-bold ${isOverdue ? "text-red-600" : "text-green-600"}`}>
                          {formatCurrency(invoice.total)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Services Preview */}
                {invoice.lineItems && invoice.lineItems.length > 0 && (
                  <div>
                    <h3 className="font-semibold mb-3">Services Provided</h3>
                    <div className="border rounded-lg overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-gray-100 dark:bg-gray-800">
                          <tr>
                            <th className="text-left p-2">Description</th>
                            <th className="text-center p-2">Qty</th>
                            <th className="text-right p-2">Amount</th>
                          </tr>
                        </thead>
                        <tbody>
                          {invoice.lineItems.slice(0, 3).map((item, idx) => (
                            <tr key={idx} className="border-t">
                              <td className="p-2">{item.description}</td>
                              <td className="text-center p-2">{item.quantity}</td>
                              <td className="text-right p-2 font-semibold">
                                {formatCurrency(item.amount)}
                              </td>
                            </tr>
                          ))}
                          {invoice.lineItems.length > 3 && (
                            <tr className="border-t">
                              <td colSpan={3} className="p-2 text-center text-gray-500 italic">
                                ... and {invoice.lineItems.length - 3} more items
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Payment Button */}
                <div className="text-center my-6">
                  <div className="inline-block bg-gradient-to-r from-purple-600 to-blue-600 text-white px-8 py-3 rounded-lg font-semibold shadow-lg">
                    ?? Pay Now Online
                  </div>
                  <p className="text-xs text-gray-500 mt-2">Click the button above to pay securely online</p>
                </div>

                {/* Payment Methods */}
                <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-2">
                  <h3 className="font-semibold mb-4">Payment Methods Accepted</h3>
                  
                  <div className="space-y-2">
                    <div>
                      <p className="font-semibold text-sm mb-2">?? Online Payment</p>
                      <ul className="text-sm text-gray-600 dark:text-gray-500 space-y-1 ml-4 list-disc">
                        <li>Credit Card (Visa, Mastercard, Amex)</li>
                        <li>M-PESA</li>
                        <li>Secure online payment portal</li>
                      </ul>
                    </div>

                    <div>
                      <p className="font-semibold text-sm mb-2">?? Bank Transfer</p>
                      <div className="bg-white dark:bg-gray-900 border rounded p-2 text-xs font-mono">
                        <p><strong>Bank Name:</strong> {settings?.bankName || "[Bank Name]"}</p>
                        <p><strong>Account Name:</strong> {firmName}</p>
                        <p><strong>Account Number:</strong> {settings?.bankAccountNumber || "[Account Number]"}</p>
                        <p><strong>Routing/SWIFT:</strong> {settings?.bankRoutingNumber || "[Routing Number]"}</p>
                        <p><strong>Reference:</strong> Invoice #{invoice.invoiceNumber}</p>
                      </div>
                      <p className="text-xs text-red-600 mt-2 italic">
                        ?? Please include invoice number in transfer reference
                      </p>
                    </div>

                    <div>
                      <p className="font-semibold text-sm mb-2">?? Check Payment</p>
                      <p className="text-sm text-gray-600 dark:text-gray-500">
                        Make checks payable to: <strong>{firmName}</strong><br />
                        Mail to: {settings?.firmAddress || "[Firm Address]"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Contact Info */}
                <div className="bg-blue-50 dark:bg-blue-950/30 border-l-4 border-blue-500 rounded p-2">
                  <h3 className="font-semibold text-blue-900 dark:text-blue-200 mb-2">
                    ? Questions About This Invoice?
                  </h3>
                  <p className="text-sm text-blue-800 dark:text-blue-300 mb-3">
                    If you have already submitted payment, please disregard this reminder. 
                    If you have any questions or need to discuss payment arrangements, please contact us:
                  </p>
                  <ul className="text-sm text-blue-800 dark:text-blue-300 space-y-1">
                    <li>?? Email: {firmEmail}</li>
                    <li>?? Phone: {firmPhone}</li>
                    <li>?? Business Hours: Monday - Friday, 9:00 AM - 5:00 PM</li>
                  </ul>
                </div>

                {/* Closing */}
                <div className="text-gray-700 dark:text-gray-300 space-y-2">
                  <p>
                    Thank you for your prompt attention to this matter. We appreciate your business 
                    and look forward to continuing to serve your legal needs.
                  </p>
                  <p>
                    Best regards,<br />
                    <strong>{firmName}</strong><br />
                    Billing Department
                  </p>
                </div>
              </div>

              {/* Footer */}
              <div className="bg-gray-100 dark:bg-gray-800 p-2 rounded-b-lg text-center text-xs text-gray-600 dark:text-gray-500 mt-6">
                <p>{firmName}</p>
                <p>{settings?.firmAddress || ""}</p>
                <p className="mt-2 text-gray-500">
                  This is an automated payment reminder. Please do not reply directly to this email.
                </p>
              </div>
            </div>

            {/* Preview Notice */}
            <div className="bg-yellow-50 dark:bg-yellow-950/30 border border-yellow-200 dark:border-yellow-800 rounded-lg p-2">
              <p className="text-sm text-yellow-800 dark:text-yellow-200">
                <strong>?? Note:</strong> This is a preview of how the email will appear. The actual email will be sent via Gmail 
                with proper formatting and styling.
              </p>
            </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};
