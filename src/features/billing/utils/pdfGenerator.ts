import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { Doc } from "@convex/_generated/dataModel";

export interface InvoiceData {
  invoice: Doc<"invoices">;
  clientName: string;
  clientEmail?: string;
  clientPhone?: string;
  firmName?: string;
  firmAddress?: string;
  firmPhone?: string;
  firmEmail?: string;
  paymentMethods?: Array<{
    type: string;
    displayName: string;
    details: Array<{
      label: string;
      value: string;
    }>;
  }>;
}

export const generateInvoicePDF = (data: InvoiceData): jsPDF => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.width;
  const pageHeight = doc.internal.pageSize.height;

  // Colors
  const primaryColor: [number, number, number] = [59, 130, 246]; // Blue
  const grayColor: [number, number, number] = [107, 114, 128];
  const darkColor: [number, number, number] = [31, 41, 55];

  // Header Background
  doc.setFillColor(...primaryColor);
  doc.rect(0, 0, pageWidth, 40, "F");

  // Title
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(28);
  doc.setFont("helvetica", "bold");
  doc.text("INVOICE", 20, 25);

  // Reset text color
  doc.setTextColor(...darkColor);

  // Firm Info (Right side)
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  const firmName = data.firmName || "Your Law Firm";
  doc.text(firmName, pageWidth - 20, 50, { align: "right" });
  
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  if (data.firmAddress) {
    doc.text(data.firmAddress, pageWidth - 20, 56, { align: "right" });
  }
  if (data.firmPhone) {
    doc.text(`Phone: ${data.firmPhone}`, pageWidth - 20, 62, { align: "right" });
  }
  if (data.firmEmail) {
    doc.text(`Email: ${data.firmEmail}`, pageWidth - 20, 68, { align: "right" });
  }

  // Invoice Info Box
  doc.setFillColor(249, 250, 251);
  doc.rect(20, 50, 90, 30, "F");
  
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.text("Invoice Number:", 25, 58);
  doc.text("Invoice Date:", 25, 66);
  doc.text("Due Date:", 25, 74);
  
  doc.setFont("helvetica", "normal");
  doc.text(data.invoice.invoiceNumber, 65, 58);
  doc.text(new Date(data.invoice.issueDate).toLocaleDateString(), 65, 66);
  doc.text(new Date(data.invoice.dueDate).toLocaleDateString(), 65, 74);

  // Bill To Section
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...primaryColor);
  doc.text("BILL TO:", 20, 95);
  
  doc.setTextColor(...darkColor);
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.text(data.clientName, 20, 103);
  
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  if (data.clientEmail) {
    doc.text(data.clientEmail, 20, 109);
  }
  if (data.clientPhone) {
    doc.text(data.clientPhone, 20, 115);
  }

  // Line Items Table
  const tableStartY = 130;
  
  autoTable(doc, {
    startY: tableStartY,
    head: [["Description", "Quantity", "Rate", "Amount"]],
    body: data.invoice.lineItems.map((item) => [
      item.description,
      item.quantity.toFixed(2),
      `KES ${item.rate.toLocaleString()}`,
      `KES ${item.amount.toLocaleString()}`,
    ]),
    headStyles: {
      fillColor: primaryColor,
      fontSize: 10,
      fontStyle: "bold",
      halign: "left",
    },
    bodyStyles: {
      fontSize: 9,
    },
    columnStyles: {
      0: { cellWidth: 90 },
      1: { halign: "right", cellWidth: 25 },
      2: { halign: "right", cellWidth: 30 },
      3: { halign: "right", cellWidth: 35 },
    },
    theme: "striped",
    margin: { left: 20, right: 20 },
  });

  // Get final Y position after table
  const finalY = (doc as any).lastAutoTable.finalY || tableStartY + 50;

  // Totals Box
  const totalsX = pageWidth - 80;
  const totalsY = finalY + 10;

  // Subtotal
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text("Subtotal:", totalsX, totalsY);
  doc.text(`KES ${data.invoice.subtotal.toLocaleString()}`, pageWidth - 20, totalsY, {
    align: "right",
  });

  // Tax (if applicable)
  if (data.invoice.tax && data.invoice.tax > 0) {
    doc.text("Tax:", totalsX, totalsY + 7);
    doc.text(`KES ${data.invoice.tax.toLocaleString()}`, pageWidth - 20, totalsY + 7, {
      align: "right",
    });
  }

  // Total
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.setDrawColor(...primaryColor);
  doc.setLineWidth(0.5);
  doc.line(totalsX - 5, totalsY + 12, pageWidth - 15, totalsY + 12);
  
  doc.text("TOTAL:", totalsX, totalsY + 20);
  doc.setTextColor(...primaryColor);
  doc.text(`KES ${data.invoice.total.toLocaleString()}`, pageWidth - 20, totalsY + 20, {
    align: "right",
  });

  // Payment Status
  doc.setTextColor(...darkColor);
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  const statusY = totalsY + 30;
  doc.text("Status:", totalsX, statusY);
  
  // Status badge
  const status = data.invoice.status.toUpperCase();
  const statusColors: Record<string, [number, number, number]> = {
    PAID: [16, 185, 129],
    SENT: [59, 130, 246],
    DRAFT: [107, 114, 128],
    OVERDUE: [239, 68, 68],
  };
  
  doc.setFillColor(...(statusColors[status] || statusColors.DRAFT));
  doc.roundedRect(pageWidth - 50, statusY - 5, 30, 8, 2, 2, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(9);
  doc.text(status, pageWidth - 35, statusY, { align: "center" });

  // Footer
  doc.setTextColor(...grayColor);
  doc.setFontSize(8);
  doc.setFont("helvetica", "italic");
  const footerText = "Thank you for your business!";
  doc.text(footerText, pageWidth / 2, pageHeight - 20, { align: "center" });

  // Payment methods
  if (data.paymentMethods && data.paymentMethods.length > 0) {
    let paymentY = pageHeight - 55;
    doc.setTextColor(...darkColor);
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text("Payment Methods:", 20, paymentY);

    doc.setFontSize(8);
    paymentY += 6;

    for (const method of data.paymentMethods) {
      doc.setFont("helvetica", "bold");
      doc.text(method.displayName, 20, paymentY);
      paymentY += 5;

      doc.setFont("helvetica", "normal");
      if (method.details && Array.isArray(method.details)) {
        for (const detail of method.details) {
          if (detail.label && detail.value) {
            doc.text(`${detail.label}: ${detail.value}`, 25, paymentY);
            paymentY += 4;
          }
        }
      }
      paymentY += 2;
    }
  }

  // Payment terms
  if (data.invoice.notes) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text("Notes:", 20, pageHeight - 30);
    const splitNotes = doc.splitTextToSize(data.invoice.notes, pageWidth - 40);
    doc.text(splitNotes, 20, pageHeight - 25);
  }

  return doc;
};

export const downloadInvoicePDF = (data: InvoiceData) => {
  const doc = generateInvoicePDF(data);
  doc.save(`${data.invoice.invoiceNumber}.pdf`);
};

export const getInvoicePDFBlob = (data: InvoiceData): Blob => {
  const doc = generateInvoicePDF(data);
  return doc.output("blob");
};
