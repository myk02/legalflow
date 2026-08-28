import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { format } from "date-fns";
import { useQuery } from "convex/react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";

interface PaymentLineItem {
  description: string;
  quantity: number;
  rate: number;
  amount: number;
}

interface PaymentInvoice {
  invoiceNumber: string;
  total: number;
  lineItems?: PaymentLineItem[];
}

interface PaymentClient {
  name: string;
  firstName?: string;
  email: string;
}

interface ReceiptPayment {
  _id: Id<"payments">;
  amount: number;
  paymentDate: number;
  method: string;
  reference?: string;
  client: PaymentClient;
  invoice?: PaymentInvoice | null;
}

interface ReceiptPreviewDialogProps {
  isOpen: boolean;
  onClose: () => void;
  payment: ReceiptPayment | null;
}

export const ReceiptPreviewDialog = ({
  isOpen,
  onClose,
  payment,
}: ReceiptPreviewDialogProps) => {
  const settings = useQuery(api.settings.get);

  if (!payment || !payment.client) return null;

  const firmName = settings?.firmName || "Your Law Firm";
  const firmEmail = settings?.firmEmail || "billing@lawfirm.com";
  const firmPhone = settings?.firmPhone || "(555) 123-4567";
  const firmAddress = settings?.firmAddress || "[Firm Address]";
  const currency = settings?.currency || "KES";

  const clientFirstName = payment.client.firstName || payment.client.name.split(" ")[0];
  const paymentDate = format(new Date(payment.paymentDate), "MMMM d, yyyy");
  const paymentMethod = payment.method.charAt(0).toUpperCase() + payment.method.slice(1).replace('_', ' ');
  
  const formatCurrency = (amount: number) => {
    return `${currency} ${amount.toLocaleString()}`;
  };

  const receiptNumber = `RCT-${Date.now()}-${payment._id.slice(-6).toUpperCase()}`;
  const invoiceNumber = payment.invoice?.invoiceNumber || "N/A";
  const originalAmount = payment.invoice?.total || payment.amount;
  
  // Calculate remaining balance (simplified for preview)
  const remainingBalance = payment.invoice ? 
    Math.max(0, payment.invoice.total - payment.amount) : 0;
  const isPaidInFull = remainingBalance === 0;

  const lineItems = payment.invoice?.lineItems || [];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-[90vw] sm:max-w-[700px] max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            ?? Receipt Preview - {receiptNumber}
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="h-[70vh] pr-4">
          <div className="space-y-2">
            {/* Email Header Info */}
            <div className="border-b pb-3">
              <p className="text-sm text-muted-foreground">
                <strong>To:</strong> {payment.client.email}
              </p>
              <p className="text-sm text-muted-foreground">
                <strong>Subject:</strong> Payment Received - Receipt for Invoice #{invoiceNumber}
              </p>
            </div>

            {/* Email Content Preview */}
            <div className="border rounded-lg p-2 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20">
              {/* Header Section */}
              <div className="bg-gradient-to-r from-green-600 to-emerald-600 text-white p-2 rounded-t-lg text-center mb-6">
                <h1 className="text-2xl font-bold">? Payment Received - Thank You!</h1>
                <p className="mt-2 opacity-95">{firmName}</p>
              </div>

              {/* Content */}
              <div className="bg-white dark:bg-gray-900 rounded-lg p-2 space-y-2">
                {/* Greeting */}
                <p className="text-gray-700 dark:text-gray-300">Dear {clientFirstName},</p>
                <p className="text-gray-700 dark:text-gray-300">
                  This email confirms that we have received your payment. Thank you for your prompt payment!
                </p>

                {/* Receipt Details Box */}
                <div className="bg-green-50 dark:bg-green-950/30 border-2 border-green-500 rounded-lg p-2">
                  <h3 className="font-semibold text-lg mb-4 text-green-900 dark:text-green-200">
                    Payment Receipt
                  </h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-500">Receipt Number:</span>
                      <span className="font-semibold">{receiptNumber}</span>
                    </div>
                    {payment.reference && (
                      <div className="flex justify-between">
                        <span className="text-gray-600 dark:text-gray-500">Transaction ID:</span>
                        <span className="font-mono text-xs bg-muted px-2 py-1 rounded">
                          {payment.reference}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-500">Payment Date:</span>
                      <span className="font-semibold">{paymentDate}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-500">Payment Method:</span>
                      <span className="font-semibold capitalize">{paymentMethod}</span>
                    </div>
                    <div className="border-t-2 border-green-500 pt-2 mt-2">
                      <div className="flex justify-between items-center">
                        <span className="text-lg font-bold">Amount Paid:</span>
                        <span className="text-2xl font-bold text-green-600">
                          {formatCurrency(payment.amount)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Invoice Information */}
                {payment.invoice && (
                  <div className="border rounded-lg p-2 bg-gray-50 dark:bg-gray-800">
                    <h3 className="font-semibold mb-3">Invoice Information</h3>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span>Invoice Number:</span>
                        <span className="font-semibold">{invoiceNumber}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Original Amount:</span>
                        <span>{formatCurrency(originalAmount)}</span>
                      </div>
                      <div className="flex justify-between text-green-600">
                        <span>Payment Applied:</span>
                        <span>-{formatCurrency(payment.amount)}</span>
                      </div>
                      <div className="flex justify-between border-t pt-2 font-semibold">
                        <span>Remaining Balance:</span>
                        <span className={remainingBalance > 0 ? "text-amber-600" : "text-green-600"}>
                          {formatCurrency(remainingBalance)}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Paid in Full or Outstanding Balance */}
                {isPaidInFull ? (
                  <div className="bg-green-50 dark:bg-green-950/30 border-l-4 border-green-500 rounded p-2">
                    <p className="font-semibold text-green-900 dark:text-green-200">
                      ? Your account is paid in full. Thank you!
                    </p>
                  </div>
                ) : remainingBalance > 0 ? (
                  <div className="bg-amber-50 dark:bg-amber-950/30 border-l-4 border-amber-500 rounded p-2">
                    <h4 className="font-semibold text-amber-900 dark:text-amber-200 mb-2">
                      Outstanding Balance
                    </h4>
                    <p className="text-sm text-amber-800 dark:text-amber-300">
                      <strong>Remaining Balance:</strong> {formatCurrency(remainingBalance)}
                    </p>
                    <p className="text-sm text-amber-800 dark:text-amber-300 mt-2">
                      This payment has been applied to your account. You still have an outstanding balance.
                    </p>
                  </div>
                ) : null}

                {/* Services Paid For */}
                {lineItems.length > 0 && (
                  <div>
                    <h3 className="font-semibold mb-3">Services Paid For</h3>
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
                          {lineItems.slice(0, 5).map((item, idx) => (
                            <tr key={idx} className="border-t">
                              <td className="p-2">{item.description}</td>
                              <td className="text-center p-2">{item.quantity}</td>
                              <td className="text-right p-2 font-semibold">
                                {formatCurrency(item.amount)}
                              </td>
                            </tr>
                          ))}
                          {lineItems.length > 5 && (
                            <tr className="border-t">
                              <td colSpan={3} className="p-2 text-center text-gray-500 italic">
                                ... and {lineItems.length - 5} more items
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex gap-2 justify-center my-6">
                  <div className="inline-block bg-gradient-to-r from-green-600 to-emerald-600 text-white px-6 py-3 rounded-lg font-semibold shadow-lg">
                    View Account Details
                  </div>
                  <div className="inline-block bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-lg font-semibold shadow-lg">
                    Download PDF Receipt
                  </div>
                </div>

                {/* Important Information */}
                <div className="border rounded-lg p-2 bg-blue-50 dark:bg-blue-950/30">
                  <h3 className="font-semibold mb-2">Important Information</h3>
                  <ul className="text-sm space-y-1 text-gray-700 dark:text-gray-300 list-disc list-inside">
                    <li>Please keep this receipt for your records</li>
                    <li>This receipt serves as proof of payment for tax purposes</li>
                    <li>If you notice any discrepancies, please contact us within 7 days</li>
                  </ul>
                </div>

                {/* Contact Info */}
                <div className="bg-blue-50 dark:bg-blue-950/30 border-l-4 border-blue-500 rounded p-2">
                  <h3 className="font-semibold text-blue-900 dark:text-blue-200 mb-2">
                    ? Questions About This Payment?
                  </h3>
                  <p className="text-sm text-blue-800 dark:text-blue-300 mb-3">
                    If you have any questions about this payment or your account, please contact us:
                  </p>
                  <ul className="text-sm text-blue-800 dark:text-blue-300 space-y-1">
                    <li>?? Email: {firmEmail}</li>
                    <li>?? Phone: {firmPhone}</li>
                    <li>?? Address: {firmAddress}</li>
                  </ul>
                </div>

                {/* Closing */}
                <div className="text-gray-700 dark:text-gray-300 space-y-2">
                  <p>
                    We appreciate your business and look forward to continuing to serve your legal needs.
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
                <p>{firmAddress}</p>
                <p className="mt-2 text-gray-500">
                  This is an automated receipt. Please keep for your records.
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
